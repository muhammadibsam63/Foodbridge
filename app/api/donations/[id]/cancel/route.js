import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import { requireUser, ok, fail, handleError, checkRate } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify, notifyMany } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { fullDonation } from '@/lib/shapes';
import { transitionUpdate } from '@/lib/lifecycle';

const CANCELLABLE = ['draft', 'available', 'requested', 'accepted', 'ready_for_pickup'];

export async function POST(req, { params }) {
  const auth = await requireUser(['donor', 'admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'donation-cancel', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);

    await connectDB();
    const donation = await Donation.findById(id).lean();
    if (!donation) return fail('Donation not found.', 404);

    const isAdmin = auth.user.role === 'admin';
    if (!isAdmin && String(donation.donor) !== auth.user.id) return fail('Donation not found.', 404);
    if (!CANCELLABLE.includes(donation.status)) {
      return fail(`This donation cannot be cancelled because it is already ${donation.status.replaceAll('_', ' ')}.`, 409);
    }

    const now = new Date();
    const updated = await Donation.findOneAndUpdate(
      { _id: id, status: donation.status },
      transitionUpdate(donation.status, 'cancelled', auth.user, { cancelledAt: now }, isAdmin ? 'Cancelled by admin' : 'Cancelled by donor'),
      { new: true }
    );
    if (!updated) return fail('The donation changed before it could be cancelled. Refresh and try again.', 409);

    const openRequests = await DonationRequest.find({
      donation: id,
      status: { $in: ['pending', 'approved'] },
    })
      .select('_id organization')
      .lean();

    const reason = isAdmin
      ? `The donation was cancelled by a FoodBridge administrator.${donation.moderationNote ? ` ${donation.moderationNote}` : ''}`
      : 'The donor cancelled this donation.';

    await DonationRequest.updateMany(
      { donation: id, status: { $in: ['pending', 'approved'] } },
      { $set: { status: 'cancelled', respondedAt: now, donorResponseNote: reason } }
    );
    await PickupVerification.updateMany({ donation: id, status: 'active' }, { $set: { status: 'revoked' } });

    await notifyMany(
      openRequests.map((r) => r.organization),
      {
        type: NOTIFICATION_TYPES.DONATION_CANCELLED,
        title: 'Donation cancelled',
        message: `"${donation.title}" was cancelled. ${reason}`,
        link: '/welfare/requests',
      }
    );

    if (isAdmin) {
      await notify(donation.donor, {
        type: NOTIFICATION_TYPES.DONATION_CANCELLED,
        title: 'Your donation was cancelled by an admin',
        message: `"${donation.title}" was cancelled by a FoodBridge administrator.${donation.moderationNote ? ` Note: ${donation.moderationNote}` : ''}`,
        link: '/donor/history',
      });
    }

    await logActivity({
      actor: auth.user,
      action: 'donation.cancel',
      entityType: 'Donation',
      entityId: id,
      description: `${isAdmin ? 'Admin' : 'Donor'} cancelled donation "${donation.title}"`,
      meta: { previousStatus: donation.status, affectedRequests: openRequests.length },
      req,
    });

    return ok({ donation: fullDonation(updated), message: 'Donation cancelled.' });
  } catch (error) {
    return handleError(error);
  }
}
