import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import PickupVerification from '../models/PickupVerification.js';
import { NOTIFICATION_TYPES } from './constants.js';
import { notify, notifyMany } from './notifications.js';
import { getPlatformConfig } from './settings.js';

// Allowed donation status changes. Every transition is checked on the server.
export const DONATION_TRANSITIONS = {
  draft: ['available', 'cancelled', 'rejected'],
  // available -> draft is the donor "unpublish while editing" path (no requests yet).
  available: ['requested', 'draft', 'cancelled', 'rejected', 'expired', 'disputed'],
  requested: ['available', 'accepted', 'cancelled', 'rejected', 'expired', 'disputed'],
  accepted: ['ready_for_pickup', 'requested', 'cancelled', 'expired', 'disputed'], // requested = internal accept rollback only
  ready_for_pickup: ['picked_up', 'cancelled', 'expired', 'disputed'],
  picked_up: ['completed', 'disputed'],
  completed: ['disputed'],
  // Admin dispute resolution can restore the pre-dispute stage or close it.
  disputed: ['available', 'accepted', 'ready_for_pickup', 'picked_up', 'completed', 'cancelled', 'expired'],
  cancelled: [],
  rejected: [],
  expired: [],
};

export function canTransition(from, to) {
  if (!from) return ['draft', 'available'].includes(to); // creation
  return (DONATION_TRANSITIONS[from] || []).includes(to);
}

export function statusHistoryEntry(from, to, actor = null, note = '') {
  return {
    from: from || null,
    to,
    at: new Date(),
    actor: actor?.id || actor?._id || null,
    actorRole: actor?.role || 'system',
    note: String(note || '').slice(0, 300),
  };
}

// Builds a Mongo update that sets status (+ extra fields) and appends the
// statusHistory entry atomically. Returns null for an illegal transition so
// callers can fail with 409 instead of writing an invalid lifecycle jump.
// Same-status "transitions" (e.g. re-saving an available donation) only set
// fields and do not append history.
export function transitionUpdate(from, to, actor = null, extraSet = {}, note = '') {
  if (from === to) return { $set: { status: to, ...extraSet } };
  if (!canTransition(from, to)) return null;
  return {
    $set: { status: to, ...extraSet },
    $push: { statusHistory: statusHistoryEntry(from, to, actor, note) },
  };
}

export function getSweepState() {
  return { lastRunAt: sweepState.lastRunAt || null, inFlight: Boolean(sweepState.inFlight) };
}

const PICKUP_GRACE_HOURS = 12;

// Expires donations whose pickup window has passed and closes their open requests.
// Uses conditional updates so concurrent calls cannot double-process a donation.
//
// Throttled: this used to run on EVERY homepage/stats/browse hit (twice per
// homepage visit), each time paying ~12 sequential database round-trips for
// the legacy repair below — that alone made the homepage take ~8s. Now the
// sweep runs at most once per minute per server process and concurrent
// callers share the in-flight run. Expiry correctness does not depend on
// the sweep running on every read: browse/featured queries filter
// pickupWindowEnd > now, request creation re-checks the window, and pickup
// verification checks the code expiry — so an expired donation can never be
// listed or requested while waiting for the next sweep, which still closes
// records and sends the expiry notifications within a minute of traffic.
const SWEEP_MIN_INTERVAL_MS = 60 * 1000;
const sweepState = (globalThis.__foodbridgeExpirySweep ||= { lastRunAt: 0, inFlight: null });

export async function expireStaleDonations({ force = false } = {}) {
  if (sweepState.inFlight) return sweepState.inFlight;
  if (!force && Date.now() - sweepState.lastRunAt < SWEEP_MIN_INTERVAL_MS) return 0;
  sweepState.inFlight = runExpirySweep()
    .then((expired) => {
      sweepState.lastRunAt = Date.now();
      return expired;
    })
    .finally(() => {
      sweepState.inFlight = null;
    });
  return sweepState.inFlight;
}

async function runExpirySweep() {
  const now = new Date();
  // Repair legacy seeded records whose status was stored as a display label
  // (e.g. "Available", "Ready for Pickup") so they join the normal lifecycle
  // instead of vanishing from browse/requests/pickups. Expiry below then
  // closes any whose pickup window has already passed.
  const LEGACY_STATUSES = [
    'draft', 'available', 'requested', 'accepted', 'ready_for_pickup',
    'picked_up', 'completed', 'cancelled', 'rejected', 'expired', 'disputed',
  ];
  // The legacy repairs are independent of each other, so run them in
  // parallel instead of paying 11 sequential round-trips.
  await Promise.all([
    ...LEGACY_STATUSES.map((canonical) => {
      const labelPattern = new RegExp(`^${canonical.split('_').join('[\\s_-]+')}$`, 'i');
      return Donation.updateMany(
        { status: { $regex: labelPattern, $ne: canonical } },
        { $set: { status: canonical } }
      );
    }),
    // Backfill quantityRemaining on legacy rows so browse/min-quantity and
    // accept checks compare against a real number instead of undefined.
    Donation.updateMany(
      { $or: [{ quantityRemaining: { $exists: false } }, { quantityRemaining: null }] },
      [{ $set: { quantityRemaining: '$quantity' } }]
    ),
  ]);
  const graceCutoff = new Date(now.getTime() - PICKUP_GRACE_HOURS * 3600 * 1000);

  const found = await Donation.find({
    $or: [
      { status: { $in: ['available', 'requested'] }, pickupWindowEnd: { $lt: now } },
      { status: { $in: ['accepted', 'ready_for_pickup'] }, pickupWindowEnd: { $lt: graceCutoff } },
    ],
  })
    .select('_id donor title status pickedUpAt completedAt')
    .lean();

  // Verified/completed work must NEVER become "expired". Normally a used
  // pickup code moves the donation to picked_up/completed, which are not
  // candidates above — but legacy/seeded rows can drift (status left at
  // ready_for_pickup with a used verification, or pickedUpAt set). Expiring
  // those produced the contradictory "expired + pickup verified" display,
  // so exclude any candidate with a used verification or a pickup/
  // completion timestamp and leave it for reconciliation instead.
  const verifiedDonationIds = new Set(
    (
      await PickupVerification.find({
        donation: { $in: found.map((d) => d._id) },
        status: 'used',
      })
        .select('donation')
        .lean()
    ).map((v) => String(v.donation))
  );
  const candidates = found.filter(
    (d) => !verifiedDonationIds.has(String(d._id)) && !d.pickedUpAt && !d.completedAt
  );

  let expired = 0;
  for (const candidate of candidates) {
    const updated = await Donation.findOneAndUpdate(
      { _id: candidate._id, status: candidate.status },
      transitionUpdate(candidate.status, 'expired', null, { expiredAt: now }, 'Pickup window ended.'),
      { new: true }
    );
    if (!updated) continue;
    expired += 1;

    const openRequests = await DonationRequest.find({
      donation: candidate._id,
      status: { $in: ['pending', 'approved'] },
    })
      .select('organization')
      .lean();

    await DonationRequest.updateMany(
      { donation: candidate._id, status: { $in: ['pending', 'approved'] } },
      { $set: { status: 'expired', respondedAt: now, donorResponseNote: 'The pickup window ended before pickup.' } }
    );
    await PickupVerification.updateMany({ donation: candidate._id, status: 'active' }, { $set: { status: 'expired' } });

    await notify(candidate.donor, {
      dedupeKey: `donation-expired:${candidate._id}`,
      type: NOTIFICATION_TYPES.DONATION_EXPIRED,
      title: 'Donation expired',
      message: `"${candidate.title}" expired because its pickup window ended.`,
      link: '/donor/history',
    });
    await notifyMany(
      openRequests.map((r) => r.organization),
      {
        type: NOTIFICATION_TYPES.DONATION_EXPIRED,
        title: 'Request expired',
        message: `Your request for "${candidate.title}" expired because the pickup window ended.`,
        link: '/welfare/requests',
      }
    );
  }
  await sendExpiryReminders(now);
  return expired;
}

// One reminder per donation per pickup window (dedupeKey + unique index),
// sent from the throttled sweep only — never from the homepage/stats path.
export const EXPIRY_REMINDER_HOURS = 6;
async function sendExpiryReminders(now) {
  try {
    const config = await getPlatformConfig().catch(() => null);
    const reminderHours = config?.expiryReminderHours || EXPIRY_REMINDER_HOURS;
    const horizon = new Date(now.getTime() + reminderHours * 3600 * 1000);
    const soon = await Donation.find({
      status: { $in: ['available', 'requested', 'accepted', 'ready_for_pickup'] },
      pickupWindowEnd: { $gt: now, $lte: horizon },
    })
      .select('_id donor title status pickupWindowEnd acceptedOrganization')
      .limit(50)
      .lean();
    for (const d of soon) {
      const key = `expiry-reminder:${d._id}:${new Date(d.pickupWindowEnd).toISOString()}`;
      const hoursLeft = Math.max(1, Math.round((new Date(d.pickupWindowEnd) - now) / 3600000));
      await notify(d.donor, {
        dedupeKey: `${key}:donor`,
        type: NOTIFICATION_TYPES.EXPIRY_REMINDER,
        title: 'Pickup window ending soon',
        message: `"${d.title}" pickup window ends in about ${hoursLeft} hour${hoursLeft === 1 ? '' : 's'}.`,
        link: '/donor/donations',
      });
      if (d.acceptedOrganization) {
        await notify(d.acceptedOrganization, {
          dedupeKey: `${key}:org`,
          type: NOTIFICATION_TYPES.EXPIRY_REMINDER,
          title: 'Collect soon — window ending',
          message: `"${d.title}" pickup window ends in about ${hoursLeft} hour${hoursLeft === 1 ? '' : 's'}. Please collect it in time.`,
          link: '/welfare/pickups',
        });
      }
    }
  } catch (error) {
    console.error('[lifecycle] Expiry reminders failed:', error.message);
  }
}

export async function expirePickupCodes() {
  await PickupVerification.updateMany(
    { status: 'active', expiresAt: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );
}

// ---------------------------------------------------------------------------
// Reconciliation detector (read-only). Pure function over plain documents so
// the admin API and scripts/audit-reconciliation.mjs report identical
// findings. It never repairs anything; a human decides what to fix.
// organization on requests/pickups is the welfare *user* id (not the
// WelfareOrganization document id) — every check below assumes that.
// ---------------------------------------------------------------------------

const ACCEPTED_DONATION_STATUSES = ['accepted', 'ready_for_pickup', 'picked_up', 'completed', 'disputed'];
const TERMINAL_DONATION_STATUSES = ['completed', 'cancelled', 'rejected', 'expired'];
const KNOWN_DONATION_STATUSES = [
  'draft', 'available', 'requested', 'accepted', 'ready_for_pickup',
  'picked_up', 'completed', 'cancelled', 'rejected', 'expired', 'disputed',
];

export function detectLifecycleInconsistencies({ donations = [], requests = [], pickups = [], users = [], organizations = [] } = {}, now = new Date()) {
  const issues = [];
  const add = (code, severity, entityType, entityId, message, related = {}) =>
    issues.push({ code, severity, entityType, entityId: entityId ? String(entityId) : null, message, related });

  const userById = new Map(users.map((u) => [String(u._id), u]));
  const donationById = new Map(donations.map((d) => [String(d._id), d]));
  const requestById = new Map(requests.map((r) => [String(r._id), r]));
  const orgProfileByUser = new Map(organizations.map((o) => [String(o.user), o]));
  const requestsByDonation = new Map();
  for (const r of requests) {
    const key = String(r.donation);
    if (!requestsByDonation.has(key)) requestsByDonation.set(key, []);
    requestsByDonation.get(key).push(r);
  }

  for (const d of donations) {
    const id = String(d._id);
    const donor = d.donor ? userById.get(String(d.donor)) : null;
    if (!d.donor || !donor) add('donation_without_donor', 'critical', 'Donation', id, `Donation "${d.title || id}" has no existing donor user.`, { donor: d.donor ? String(d.donor) : null });
    else if (donor.role !== 'donor') add('donation_donor_wrong_role', 'high', 'Donation', id, `Donation "${d.title || id}" donor user has role "${donor.role}", not "donor".`, { donor: String(d.donor) });

    if (!KNOWN_DONATION_STATUSES.includes(d.status)) {
      add('donation_unknown_status', 'medium', 'Donation', id, `Donation "${d.title || id}" has unknown status "${d.status}" and is invisible to browse/requests.`);
    }
    if (['available', 'requested'].includes(d.status) && d.pickupWindowEnd && new Date(d.pickupWindowEnd) <= now) {
      add('donation_live_past_pickup_window', 'medium', 'Donation', id, `Donation "${d.title || id}" is still ${d.status} after its pickup window ended (expiry has not run).`);
    }
    const remaining = d.quantityRemaining;
    if (remaining === null || remaining === undefined) {
      add('donation_quantity_remaining_missing', 'low', 'Donation', id, `Donation "${d.title || id}" has no quantityRemaining (legacy row; backfilled on next expiry sweep).`);
    } else if (remaining < 0 || remaining > d.quantity) {
      add('donation_quantity_inconsistent', 'high', 'Donation', id, `Donation "${d.title || id}" quantityRemaining ${remaining} is outside 0..${d.quantity}.`, { quantity: d.quantity, quantityRemaining: remaining });
    } else if (remaining === 0 && ['available', 'requested'].includes(d.status)) {
      add('donation_exhausted_but_live', 'medium', 'Donation', id, `Donation "${d.title || id}" has 0 remaining but is still ${d.status}.`);
    }

    const donationRequests = requestsByDonation.get(id) || [];
    const approved = donationRequests.filter((r) => ['approved', 'completed'].includes(r.status));
    if (approved.length > 1) {
      add('duplicate_active_reservations', 'critical', 'Donation', id, `Donation "${d.title || id}" has ${approved.length} approved/completed requests; only one organization can collect it.`, { requestIds: approved.map((r) => String(r._id)) });
    }
    const approvedQuantity = approved.reduce((sum, r) => sum + (r.requestedQuantity || 0), 0);
    if (approvedQuantity > d.quantity) {
      add('approved_quantity_exceeds_donation', 'high', 'Donation', id, `Approved requests total ${approvedQuantity} but donation "${d.title || id}" only has ${d.quantity}.`, { approvedQuantity, quantity: d.quantity });
    }

    if (ACCEPTED_DONATION_STATUSES.includes(d.status)) {
      if (!d.acceptedRequest) {
        add('accepted_without_request', 'high', 'Donation', id, `Donation "${d.title || id}" is ${d.status} but acceptedRequest is empty.`, { approvedRequestIds: approved.map((r) => String(r._id)) });
      } else {
        const accepted = requestById.get(String(d.acceptedRequest));
        if (!accepted) add('accepted_request_missing', 'critical', 'Donation', id, `Donation "${d.title || id}" acceptedRequest points to a missing request.`, { acceptedRequest: String(d.acceptedRequest) });
        else {
          if (String(accepted.donation) !== id) add('accepted_request_wrong_donation', 'critical', 'Donation', id, `Donation "${d.title || id}" acceptedRequest belongs to another donation.`, { acceptedRequest: String(accepted._id) });
          if (!['approved', 'completed'].includes(accepted.status)) add('accepted_request_not_approved', 'high', 'Donation', id, `Donation "${d.title || id}" is ${d.status} but its accepted request is ${accepted.status}.`, { acceptedRequest: String(accepted._id) });
          if (d.acceptedOrganization && String(d.acceptedOrganization) !== String(accepted.organization)) {
            add('accepted_organization_mismatch', 'high', 'Donation', id, `Donation "${d.title || id}" acceptedOrganization does not match its accepted request's organization.`, { acceptedOrganization: String(d.acceptedOrganization), requestOrganization: String(accepted.organization) });
          }
          if (!d.acceptedOrganization) add('accepted_organization_missing', 'medium', 'Donation', id, `Donation "${d.title || id}" is ${d.status} but acceptedOrganization is empty.`, { requestOrganization: String(accepted.organization) });
        }
      }
    } else if (d.acceptedRequest && !TERMINAL_DONATION_STATUSES.includes(d.status)) {
      add('stale_accepted_claim', 'medium', 'Donation', id, `Donation "${d.title || id}" is ${d.status} but still carries acceptedRequest.`, { acceptedRequest: String(d.acceptedRequest) });
    }
  }

  const activeByDonationOrg = new Map();
  for (const r of requests) {
    const id = String(r._id);
    const donation = donationById.get(String(r.donation));
    if (!donation) add('request_without_donation', 'critical', 'DonationRequest', id, 'Request points to a missing donation.', { donation: r.donation ? String(r.donation) : null });
    const orgUser = r.organization ? userById.get(String(r.organization)) : null;
    if (!r.organization || !orgUser) add('request_without_organization', 'critical', 'DonationRequest', id, 'Request organization user is missing.', { organization: r.organization ? String(r.organization) : null });
    else {
      if (orgUser.role !== 'welfare') add('request_organization_wrong_role', 'high', 'DonationRequest', id, `Request organization user has role "${orgUser.role}", not "welfare".`, { organization: String(r.organization) });
      else if (!orgProfileByUser.has(String(r.organization))) add('request_organization_profile_missing', 'medium', 'DonationRequest', id, 'Request organization has no WelfareOrganization profile.', { organization: String(r.organization) });
    }
    if (donation) {
      if (r.donor && String(r.donor) !== String(donation.donor)) add('request_donor_mismatch', 'high', 'DonationRequest', id, 'Request donor does not match the donation donor.', { donation: String(donation._id) });
      if (r.requestedQuantity > donation.quantity) add('request_quantity_exceeds_donation', 'medium', 'DonationRequest', id, `Requested ${r.requestedQuantity} but donation only has ${donation.quantity}.`, { donation: String(donation._id) });
      if (['approved', 'completed'].includes(r.status) && !ACCEPTED_DONATION_STATUSES.includes(donation.status)) {
        add('approved_request_donation_not_accepted', 'high', 'DonationRequest', id, `Request is ${r.status} but its donation is ${donation.status}; the organization sees it as accepted while browse may still list it.`, { donation: String(donation._id), donationStatus: donation.status });
      }
      if (r.status === 'pending' && [...ACCEPTED_DONATION_STATUSES, 'cancelled', 'rejected', 'expired'].includes(donation.status)) {
        add('stale_pending_request', 'medium', 'DonationRequest', id, `Request is still pending although its donation is ${donation.status}.`, { donation: String(donation._id), donationStatus: donation.status });
      }
    }
    if (['pending', 'approved'].includes(r.status)) {
      const key = `${r.donation}:${r.organization}`;
      if (activeByDonationOrg.has(key)) {
        add('duplicate_active_request_same_org', 'high', 'DonationRequest', id, 'Organization has more than one active request for the same donation.', { donation: String(r.donation), organization: String(r.organization), otherRequest: activeByDonationOrg.get(key) });
      } else activeByDonationOrg.set(key, id);
    }
  }

  const activePickupsByDonation = new Map();
  for (const p of pickups) {
    const id = String(p._id);
    const donation = donationById.get(String(p.donation));
    const request = requestById.get(String(p.request));
    if (!donation) add('pickup_without_donation', 'critical', 'PickupVerification', id, 'Pickup verification points to a missing donation.', { donation: p.donation ? String(p.donation) : null });
    if (!request) add('pickup_without_request', 'critical', 'PickupVerification', id, 'Pickup verification points to a missing request.', { request: p.request ? String(p.request) : null });
    if (request) {
      if (p.status === 'active' && !['approved', 'completed'].includes(request.status)) {
        add('pickup_without_accepted_request', 'high', 'PickupVerification', id, `Active pickup code exists but its request is ${request.status}, not approved.`, { request: String(request._id) });
      }
      if (String(p.organization) !== String(request.organization)) add('pickup_organization_mismatch', 'high', 'PickupVerification', id, 'Pickup organization does not match its request organization; the accepted organization cannot verify it.', { request: String(request._id) });
      if (String(p.donation) !== String(request.donation)) add('pickup_donation_mismatch', 'high', 'PickupVerification', id, 'Pickup donation does not match its request donation.', { request: String(request._id) });
    }
    if (donation) {
      if (String(p.donor) !== String(donation.donor)) add('pickup_donor_mismatch', 'medium', 'PickupVerification', id, 'Pickup donor does not match the donation donor.', { donation: String(donation._id) });
      if (p.status === 'active' && TERMINAL_DONATION_STATUSES.includes(donation.status)) {
        add('active_pickup_terminal_donation', 'high', 'PickupVerification', id, `Pickup code is still active although its donation is ${donation.status}.`, { donation: String(donation._id) });
      }
      if (p.status === 'used' && ['expired', 'cancelled', 'rejected'].includes(donation.status)) {
        add('verified_pickup_terminal_donation', 'critical', 'PickupVerification', id, `Pickup was verified (used) but its donation is ${donation.status}; verified/completed work must never be shown as ${donation.status}.`, { donation: String(donation._id), donationStatus: donation.status });
      } else if (p.status === 'used' && !['picked_up', 'completed'].includes(donation.status)) {
        add('used_pickup_donation_not_picked_up', 'medium', 'PickupVerification', id, `Pickup code was used but its donation is ${donation.status}.`, { donation: String(donation._id) });
      }
    }
    if (p.status === 'active') {
      const key = String(p.donation);
      if (activePickupsByDonation.has(key)) add('duplicate_active_pickups', 'high', 'PickupVerification', id, 'Donation has more than one active pickup verification.', { donation: key, otherPickup: activePickupsByDonation.get(key) });
      else activePickupsByDonation.set(key, id);
    }
  }

  for (const org of organizations) {
    const user = org.user ? userById.get(String(org.user)) : null;
    if (!user) add('organization_profile_without_user', 'high', 'WelfareOrganization', org._id, `Organization profile "${org.orgName || ''}" points to a missing user.`, { user: org.user ? String(org.user) : null });
    else if (user.role !== 'welfare') add('organization_profile_wrong_role', 'medium', 'WelfareOrganization', org._id, `Organization profile "${org.orgName || ''}" user has role "${user.role}".`, { user: String(org.user) });
  }

  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  issues.sort((a, b) => order[a.severity] - order[b.severity] || a.code.localeCompare(b.code));
  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
  const byCode = {};
  for (const issue of issues) {
    bySeverity[issue.severity] += 1;
    byCode[issue.code] = (byCode[issue.code] || 0) + 1;
  }
  return {
    generatedAt: now.toISOString(),
    readOnly: true,
    healthy: issues.length === 0,
    scanned: {
      donations: donations.length,
      requests: requests.length,
      pickups: pickups.length,
      users: users.length,
      organizations: organizations.length,
    },
    summary: { total: issues.length, bySeverity, byCode },
    issues,
  };
}
