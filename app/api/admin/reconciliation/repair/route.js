import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import { requireUser, ok, handleError, checkRate } from '@/lib/api';
import { logActivity } from '@/lib/activity';

export const dynamic = 'force-dynamic';

// Admin-only, explicit, conservative data repair for known legacy issues.
// Only unambiguous corrections, each derived from an authoritative record:
// 1. Pickup donor/organization re-synced from its donation/request.
// 2. Orphan pickup (request missing) deleted ONLY when its code is expired
//    and the donation is in a terminal state.
// 3. quantityRemaining recomputed for accepted+ donations from the approved
//    request quantity.
// Every repair is audit-logged with before/after values. Nothing else is
// touched; ambiguous records are left for manual review.
export async function POST(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'admin-repair', { limit: 10, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    await connectDB();
    const repairs = [];

    const pickups = await PickupVerification.find()
      .select('donation request donor organization status')
      .lean();
    for (const pickup of pickups) {
      const [donation, request] = await Promise.all([
        Donation.findById(pickup.donation).select('donor status title').lean(),
        DonationRequest.findById(pickup.request).select('organization').lean(),
      ]);
      if (!request) {
        if (pickup.status === 'expired' && donation && ['expired', 'cancelled', 'rejected'].includes(donation.status)) {
          await PickupVerification.deleteOne({ _id: pickup._id });
          repairs.push({ type: 'orphan_pickup_deleted', pickupId: String(pickup._id), donationTitle: donation.title });
        }
        continue;
      }
      const set = {};
      if (donation && String(pickup.donor) !== String(donation.donor)) set.donor = donation.donor;
      if (String(pickup.organization) !== String(request.organization)) set.organization = request.organization;
      if (Object.keys(set).length) {
        await PickupVerification.updateOne({ _id: pickup._id }, { $set: set });
        repairs.push({
          type: 'pickup_refs_resynced',
          pickupId: String(pickup._id),
          donationTitle: donation?.title || '',
          fields: Object.keys(set),
        });
      }
    }

    const acceptedDonations = await Donation.find({
      status: { $in: ['accepted', 'ready_for_pickup', 'picked_up', 'completed'] },
    })
      .select('title quantity quantityRemaining')
      .lean();
    for (const donation of acceptedDonations) {
      const approved = await DonationRequest.findOne({
        donation: donation._id,
        status: { $in: ['approved', 'completed'] },
      })
        .select('requestedQuantity')
        .lean();
      if (!approved) continue;
      const expected = Math.max(0, donation.quantity - approved.requestedQuantity);
      if (donation.quantityRemaining !== expected) {
        await Donation.updateOne({ _id: donation._id }, { $set: { quantityRemaining: expected } });
        repairs.push({
          type: 'quantity_remaining_fixed',
          donationId: String(donation._id),
          donationTitle: donation.title,
          from: donation.quantityRemaining,
          to: expected,
        });
      }
    }

    await logActivity({
      actor: auth.user,
      action: 'admin.reconciliation_repair',
      entityType: 'System',
      entityId: '',
      description: `Reconciliation repair applied ${repairs.length} fix(es)`,
      meta: { repairs },
      req,
    });

    return ok({ repaired: repairs.length, repairs });
  } catch (error) {
    return handleError(error);
  }
}
