import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import PickupVerification from '../models/PickupVerification.js';
import { NOTIFICATION_TYPES } from './constants.js';
import { notify, notifyMany } from './notifications.js';

// Allowed donation status changes. Every transition is checked on the server.
export const DONATION_TRANSITIONS = {
  draft: ['available', 'cancelled', 'rejected'],
  available: ['requested', 'cancelled', 'rejected', 'expired'],
  requested: ['available', 'accepted', 'cancelled', 'rejected', 'expired'],
  accepted: ['ready_for_pickup', 'cancelled', 'expired'],
  ready_for_pickup: ['picked_up', 'cancelled', 'expired'],
  picked_up: ['completed'],
  completed: [],
  cancelled: [],
  rejected: [],
  expired: [],
};

export function canTransition(from, to) {
  return (DONATION_TRANSITIONS[from] || []).includes(to);
}

const PICKUP_GRACE_HOURS = 12;

// Expires donations whose pickup window has passed and closes their open requests.
// Uses conditional updates so concurrent calls cannot double-process a donation.
export async function expireStaleDonations() {
  const now = new Date();
  // Repair legacy seeded records whose status was stored as a display label
  // (e.g. "Available") so they join the normal lifecycle instead of vanishing.
  await Donation.updateMany(
    { status: 'Available', pickupWindowEnd: { $gt: now } },
    { $set: { status: 'available' } }
  );
  await Donation.updateMany(
    { status: 'Available', $or: [{ pickupWindowEnd: { $lte: now } }, { pickupWindowEnd: { $exists: false } }, { pickupWindowEnd: null }] },
    { $set: { status: 'expired', expiredAt: now } }
  );
  const graceCutoff = new Date(now.getTime() - PICKUP_GRACE_HOURS * 3600 * 1000);

  const candidates = await Donation.find({
    $or: [
      { status: { $in: ['available', 'requested'] }, pickupWindowEnd: { $lt: now } },
      { status: { $in: ['accepted', 'ready_for_pickup'] }, pickupWindowEnd: { $lt: graceCutoff } },
    ],
  })
    .select('_id donor title status')
    .lean();

  let expired = 0;
  for (const candidate of candidates) {
    const updated = await Donation.findOneAndUpdate(
      { _id: candidate._id, status: candidate.status },
      { $set: { status: 'expired', expiredAt: now } },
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
  return expired;
}

export async function expirePickupCodes() {
  await PickupVerification.updateMany(
    { status: 'active', expiresAt: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );
}
