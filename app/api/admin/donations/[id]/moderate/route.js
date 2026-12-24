import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify, notifyMany } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { fullDonation } from '@/lib/shapes';
import { transitionUpdate } from '@/lib/lifecycle';

const schema = z.object({
  action: z.enum(['reject', 'cancel'], { errorMap: () => ({ message: 'Choose reject or cancel.' }) }),
  note: z.string().trim().min(5, 'Add a short moderation note (at least 5 characters).').max(300, 'Note is too long.'),
});

export async function POST(req, { params }) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'admin-moderate', { limit: 80, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);

    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = schema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { action, note } = parsed.data;

    await connectDB();
    const donation = await Donation.findById(id).lean();
    if (!donation) return fail('Donation not found.', 404);

    const now = new Date();
    const allowedFrom = action === 'reject' ? ['draft', 'available', 'requested'] : ['available', 'requested', 'accepted', 'ready_for_pickup'];
    if (!allowedFrom.includes(donation.status)) {
      return fail(
        `A donation with status "${donation.status.replaceAll('_', ' ')}" cannot be ${action === 'reject' ? 'rejected' : 'cancelled'}.`,
        409
      );
    }

    const nextStatus = action === 'reject' ? 'rejected' : 'cancelled';
    const update = transitionUpdate(donation.status, nextStatus, auth.user, {
      moderationNote: note,
      ...(action === 'cancel' ? { cancelledAt: now } : {}),
    }, note);
    if (!update) return fail('This moderation action is not allowed from the current status.', 409);
    const updated = await Donation.findOneAndUpdate(
      { _id: id, status: donation.status },
      update,
      { new: true }
    );
    if (!updated) return fail('The donation changed before moderation could be applied. Refresh and try again.', 409);

    const openRequests = await DonationRequest.find({ donation: id, status: { $in: ['pending', 'approved'] } })
      .select('organization')
      .lean();

    await DonationRequest.updateMany(
      { donation: id, status: { $in: ['pending', 'approved'] } },
      {
        $set: {
          status: action === 'reject' ? 'rejected' : 'cancelled',
          respondedAt: now,
          donorResponseNote: `This listing was ${action === 'reject' ? 'removed' : 'cancelled'} by a FoodBridge administrator. ${note}`,
        },
      }
    );
    await PickupVerification.updateMany({ donation: id, status: 'active' }, { $set: { status: 'revoked' } });

    await notify(donation.donor, {
      type: NOTIFICATION_TYPES.DONATION_CANCELLED,
      title: action === 'reject' ? 'Listing removed by admin' : 'Donation cancelled by admin',
      message: `"${donation.title}" was ${action === 'reject' ? 'removed' : 'cancelled'} by a FoodBridge administrator. Reason: ${note}`,
      link: '/donor/history',
    });
    await notifyMany(
      openRequests.map((r) => r.organization),
      {
        type: NOTIFICATION_TYPES.DONATION_CANCELLED,
        title: 'Donation no longer available',
        message: `"${donation.title}" was ${action === 'reject' ? 'removed' : 'cancelled'} by a FoodBridge administrator. ${note}`,
        link: '/welfare/requests',
      }
    );

    await logActivity({
      actor: auth.user,
      action: action === 'reject' ? 'donation.reject' : 'donation.admin_cancel',
      entityType: 'Donation',
      entityId: id,
      description: `Admin ${action === 'reject' ? 'rejected' : 'cancelled'} donation "${donation.title}" — ${note}`,
      meta: { previousStatus: donation.status, affectedRequests: openRequests.length },
      req,
    });

    return ok({
      donation: fullDonation(updated),
      message: action === 'reject' ? 'Listing rejected. The donor and affected organizations were notified.' : 'Donation cancelled. The donor and affected organizations were notified.',
    });
  } catch (error) {
    return handleError(error);
  }
}
