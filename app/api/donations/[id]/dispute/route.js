import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { disputeCreateSchema, disputeResolveSchema } from '@/lib/validation';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { canTransition, transitionUpdate } from '@/lib/lifecycle';
import { notify, notifyAdmins } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { fullDonation } from '@/lib/shapes';

export const dynamic = 'force-dynamic';

const DISPUTABLE = ['available', 'requested', 'accepted', 'ready_for_pickup', 'picked_up', 'completed'];

// Donor or accepted organization raises a dispute; donation moves to
// 'disputed' (excluded from browse/requests) until an admin resolves it.
export async function POST(req, { params }) {
  const auth = await requireUser(['donor', 'welfare']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'donation-dispute', { limit: 10, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = disputeCreateSchema.safeParse(body);
    if (parsed.success === false) return zodFail(parsed.error);
    await connectDB();
    const donation = await Donation.findById(id).lean();
    if (!donation) return fail('Donation not found.', 404);
    const isDonor = String(donation.donor) === auth.user.id;
    const isOrg = donation.acceptedOrganization && String(donation.acceptedOrganization) === auth.user.id;
    if (!isDonor && !isOrg) return fail('Donation not found.', 404);
    if (!DISPUTABLE.includes(donation.status) || !canTransition(donation.status, 'disputed')) {
      return fail(`A donation with status "${donation.status.replaceAll('_', ' ')}" cannot be disputed.`, 409);
    }
    const now = new Date();
    const updated = await Donation.findOneAndUpdate(
      { _id: id, status: donation.status },
      transitionUpdate(donation.status, 'disputed', auth.user, {
        disputedAt: now,
        disputeReason: parsed.data.reason,
        disputedBy: auth.user.id,
      }, parsed.data.reason),
      { new: true }
    );
    if (!updated) return fail('The donation changed before the dispute was saved. Refresh and try again.', 409);
    await notifyAdmins({
      type: NOTIFICATION_TYPES.DONATION_DISPUTED,
      title: 'Donation disputed',
      message: `"${donation.title}" was disputed by ${auth.user.name}: ${parsed.data.reason}`,
      link: '/admin/donations',
    });
    const otherParty = isDonor ? donation.acceptedOrganization : donation.donor;
    if (otherParty) {
      await notify(otherParty, {
        type: NOTIFICATION_TYPES.DONATION_DISPUTED,
        title: 'Donation disputed',
        message: `"${donation.title}" is under dispute review. Reason: ${parsed.data.reason}`,
        link: isDonor ? '/welfare/requests' : '/donor/history',
      });
    }
    await logActivity({
      actor: auth.user, action: 'donation.dispute', entityType: 'Donation', entityId: id,
      description: `Disputed donation "${donation.title}": ${parsed.data.reason}`,
      meta: { previousStatus: donation.status }, req,
    });
    return ok({ donation: fullDonation(updated), message: 'Dispute raised. An administrator will review it.' });
  } catch (error) {
    return handleError(error);
  }
}

// Admin resolves a dispute back to a lifecycle stage (or closes it).
export async function PATCH(req, { params }) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = disputeResolveSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    await connectDB();
    const donation = await Donation.findById(id).lean();
    if (!donation) return fail('Donation not found.', 404);
    if (donation.status !== 'disputed') return fail('This donation is not disputed.', 409);
    const now = new Date();
    const extra = { disputeReason: '', disputedBy: null, disputedAt: null };
    if (parsed.data.resolution === 'completed') extra.completedAt = donation.completedAt || now;
    if (parsed.data.resolution === 'cancelled') extra.cancelledAt = now;
    if (parsed.data.resolution === 'expired') extra.expiredAt = now;
    const updated = await Donation.findOneAndUpdate(
      { _id: id, status: 'disputed' },
      transitionUpdate('disputed', parsed.data.resolution, auth.user, extra, parsed.data.note || 'Dispute resolved'),
      { new: true }
    );
    if (!updated) return fail('The donation changed before resolution. Refresh and try again.', 409);
    for (const recipient of [donation.donor, donation.acceptedOrganization].filter(Boolean)) {
      await notify(recipient, {
        type: NOTIFICATION_TYPES.DONATION_DISPUTED,
        title: 'Dispute resolved',
        message: `"${donation.title}" dispute was resolved; status is now ${parsed.data.resolution.replaceAll('_', ' ')}.${parsed.data.note ? ` Note: ${parsed.data.note}` : ''}`,
        link: '/notifications',
      });
    }
    await logActivity({
      actor: auth.user, action: 'donation.dispute_resolve', entityType: 'Donation', entityId: id,
      description: `Resolved dispute on "${donation.title}" -> ${parsed.data.resolution}`,
      meta: { resolution: parsed.data.resolution }, req,
    });
    return ok({ donation: fullDonation(updated), message: 'Dispute resolved.' });
  } catch (error) {
    return handleError(error);
  }
}
