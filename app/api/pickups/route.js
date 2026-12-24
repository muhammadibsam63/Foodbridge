import { connectDB } from '@/lib/mongodb';
import PickupVerification from '@/models/PickupVerification';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import WelfareOrganization from '@/models/WelfareOrganization';
import User from '@/models/User';
import { requireUser, ok, handleError } from '@/lib/api';
import { VERIFICATION_STATUSES } from '@/lib/constants';
import { expireStaleDonations, expirePickupCodes } from '@/lib/lifecycle';
import { appUrl } from '@/lib/email';
import { serialize } from '@/lib/serialize';
import { displayPickupSecrets, isLegacyPickupRecord, legacyMigrationUpdate } from '@/lib/pickupSecurity';

export const dynamic = 'force-dynamic';

const RANK = { awaiting_ready: 0, active: 1, expired: 2, used: 3, revoked: 4 };

// Pickup items for the signed-in role.
// - Donors and organizations see every accepted request, including ones that are
//   still waiting for the donor to mark them ready (no code yet).
// - One-time codes and QR tokens are returned only to the donor who owns the pickup.
export async function GET(req) {
  const auth = await requireUser(['donor','welfare','admin']);
  if (auth.response) return auth.response;
  const { user } = auth;

  try {
    await connectDB();
    await expireStaleDonations();
    await expirePickupCodes();

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get('status');
    const status = statusParam && [...VERIFICATION_STATUSES,'awaiting_ready'].includes(statusParam) ? statusParam : '';

    const query = {};
    if (user.role === 'donor' || user.role === 'welfare') {
      // Scope by request ownership (source of truth), so a legacy verification
      // record with a stale donor/organization ref still shows to its owner.
      const field = user.role === 'donor' ? 'donor' : 'organization';
      const owned = await DonationRequest.find({ [field]: user.id }).select('_id').lean();
      query.request = { $in: owned.map((r) => r._id) };
    }
    if (status && status !== 'awaiting_ready') query.status = status;
    if (status === 'awaiting_ready') query._id = null; // only synthetic items below

    let finder = PickupVerification.find(query).sort({ createdAt: -1 }).limit(100);
    if (user.role === 'donor') finder = finder.select('+code +token +codeCipher +tokenCipher +codeHash +tokenHash');
    const verifications = await finder.lean();
    // Opportunistically migrate the donor's legacy plaintext codes to
    // hash+cipher (same code/QR keeps working for the organization).
    if (user.role === 'donor') {
      await Promise.all(
        verifications
          .filter((v) => v.status === 'active' && isLegacyPickupRecord(v))
          .map((v) => {
            const migration = legacyMigrationUpdate(v);
            return migration ? PickupVerification.updateOne({ _id: v._id }, migration) : null;
          })
      );
    }

    // Accepted requests that do not have a pickup verification record yet.
    let pendingReady = [];
    if (!status || status === 'active' || status === 'awaiting_ready') {
      const allVerificationRequestIds = await PickupVerification.find(
        user.role === 'admin' ? {} : {}
      ).select('request').lean();
      const reqQuery = {
        status: 'approved',
        _id: { $nin: allVerificationRequestIds.map((v) => v.request) },
      };
      if (user.role === 'donor') reqQuery.donor = user.id;
      else if (user.role === 'welfare') reqQuery.organization = user.id;
      const candidates = await DonationRequest.find(reqQuery).sort({ respondedAt: -1 }).limit(50).lean();
      const candidateDonations = await Donation.find({ _id: { $in: candidates.map((r) => r.donation) } }).select('status').lean();
      const liveDonationIds = new Set(candidateDonations.filter((d) => ['accepted','ready_for_pickup'].includes(d.status)).map((d) => String(d._id)));
      pendingReady = candidates.filter((r) => liveDonationIds.has(String(r.donation)));
    }

    const requestIds = [...new Set([...verifications.map((v) => String(v.request)), ...pendingReady.map((r) => String(r._id))])];
    const donationIds = [...new Set([...verifications.map((v) => String(v.donation)), ...pendingReady.map((r) => String(r.donation))])];
    const orgUserIds = [...new Set([...verifications.map((v) => String(v.organization)), ...pendingReady.map((r) => String(r.organization))])];

    const [donations, requests, orgs] = await Promise.all([
      Donation.find({ _id: { $in: donationIds } }).lean(),
      DonationRequest.find({ _id: { $in: requestIds } }).select('pickupContactName pickupContactPhone vehicleType status organization donor donation requestedQuantity').lean(),
      WelfareOrganization.find({ user: { $in: orgUserIds } }).lean(),
    ]);

    const donorIds = [...new Set(donations.map((d) => String(d.donor)))];
    const donors = await User.find({ _id: { $in: donorIds } }).select('name').lean();

    const donationMap = new Map(donations.map((d) => [String(d._id), d]));
    const requestMap = new Map(requests.map((r) => [String(r._id), r]));
    const orgMap = new Map(orgs.map((o) => [String(o.user), o]));
    const donorMap = new Map(donors.map((d) => [String(d._id), d]));

    function shapeDonation(donation, revealAddress, isWelfare, isAdmin) {
      if (!donation) return null;
      return {
        _id: donation._id,
        title: donation.title,
        category: donation.category,
        imageUrl: donation.imageUrl || '',
        quantity: donation.quantity,
        quantityUnit: donation.quantityUnit,
        pickupArea: donation.pickupArea,
        pickupWindowStart: donation.pickupWindowStart,
        pickupWindowEnd: donation.pickupWindowEnd,
        storageConditions: donation.storageConditions,
        specialInstructions: donation.specialInstructions || '',
        status: donation.status,
        pickupAddress: revealAddress ? donation.pickupAddress : undefined,
        lat: revealAddress ? donation.lat : undefined,
        lng: revealAddress ? donation.lng : undefined,
        donorName: isWelfare || isAdmin ? donorMap.get(String(donation.donor))?.name || null : undefined,
      };
    }

    function shapeOrg(org) {
      return org
        ? { orgName: org.orgName, area: org.area, contactPerson: org.contactPerson, phone: org.phone }
        : null;
    }

    const isDonor = user.role === 'donor';
    const isWelfare = user.role === 'welfare';
    const isAdmin = user.role === 'admin';

    const items = verifications.map((v) => {
      const donation = donationMap.get(String(v.donation));
      const request = requestMap.get(String(v.request));
      const revealAddress = isAdmin || (isWelfare && ['active', 'awaiting_ready', 'used'].includes(v.status)) || (isDonor && ['accepted', 'ready_for_pickup', 'picked_up', 'completed'].includes(donation?.status || ''));
      return serialize({
        _id: v._id,
        kind: 'verification',
        status: v.status,
        issuedAt: v.issuedAt,
        expiresAt: v.expiresAt,
        usedAt: v.usedAt,
        method: v.method,
        requestId: String(v.request),
        code: isDonor && v.status === 'active' ? displayPickupSecrets(v).code : undefined,
        attempts: v.attempts || 0,
        lockedUntil: v.lockedUntil || null,
        boundVolunteer: v.volunteer ? String(v.volunteer) : null,
        token: isDonor && v.status === 'active' ? displayPickupSecrets(v).token : undefined,
        qrPayload: isDonor && v.status === 'active' ? appUrl(`/welfare/verify?token=${displayPickupSecrets(v).token}`) : undefined,
        donation: shapeDonation(donation, revealAddress, isWelfare, isAdmin),
        organization: shapeOrg(orgMap.get(String(v.organization))),
        request: request
          ? {
              pickupContactName: request.pickupContactName,
              requestedQuantity: request.requestedQuantity,
              pickupContactPhone: isDonor || isAdmin ? request.pickupContactPhone : undefined,
              vehicleType: request.vehicleType || '',
            }
          : null,
        createdAt: v.createdAt,
      });
    });

    for (const r of pendingReady) {
      const donation = donationMap.get(String(r.donation));
      if (!donation) continue;
      items.push(
        serialize({
          _id: null,
          kind: 'awaiting_ready',
          status: 'awaiting_ready',
          issuedAt: null,
          expiresAt: null,
          usedAt: null,
          method: null,
          requestId: String(r._id),
          donation: shapeDonation(donation, isDonor || isWelfare || isAdmin, isWelfare, isAdmin),
          organization: shapeOrg(orgMap.get(String(r.organization))),
          request: {
            pickupContactName: r.pickupContactName,
            requestedQuantity: r.requestedQuantity,
            pickupContactPhone: isDonor || isAdmin ? r.pickupContactPhone : undefined,
            vehicleType: r.vehicleType || '',
          },
          createdAt: r.readyAt || r.respondedAt || r.createdAt,
        })
      );
    }

    items.sort((a, b) => (RANK[a.status] ?? 9) - (RANK[b.status] ?? 9) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return ok({ pickups: items });
  } catch (error) {
    return handleError(error);
  }
}
