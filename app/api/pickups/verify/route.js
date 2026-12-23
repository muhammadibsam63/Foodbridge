import { connectDB } from '@/lib/mongodb';
import PickupVerification from '@/models/PickupVerification';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { verifyPickupSchema } from '@/lib/validation';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { formatDateTime } from '@/utils/format';

// One-time pickup verification. The organization enters the donor's 6-digit code
// or opens the QR link (?token=). Each code/token can be used exactly once.
export async function POST(req) {
  const auth = await requireUser(
    ['welfare'],
    'Only the assigned welfare organization can verify this pickup. Sign in with the welfare organization account whose request was accepted for this donation.'
  );
  if (auth.response) return auth.response;

  // Limited attempts per organization make guessing a 6-digit code impractical.
  const limited = checkRate(req, 'pickup-verify', { limit: 20, windowMs: 10 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = verifyPickupSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { token, code, requestId } = parsed.data;

    await connectDB();
    const org = await WelfareOrganization.findOne({ user: auth.user.id }).select('orgName verificationStatus').lean();
    if (!org || org.verificationStatus !== 'approved') {
      return fail('Only verified organizations can verify pickups.', 403);
    }

    let verification;
    let method = 'code';

    if (token) {
      method = 'qr';
      verification = await PickupVerification.findOne({ token }).select('+token +code');
      if (!verification) return fail('This QR code is not valid. Ask the donor to show a new pickup code.', 400);
      if (String(verification.organization) !== auth.user.id) {
        await logActivity({ actor: auth.user, action: 'pickup.verify_failed', entityType: 'Donation', entityId: verification.donation, description: 'Pickup verification failed: code belongs to another organization', meta: { reason: 'wrong_organization', requestId: String(verification.request) }, req });
        return fail('This pickup code belongs to another organization.', 403);
      }
    } else {
      if (!requestId) return fail('Choose the accepted donation you are collecting.', 400);
      const request = await DonationRequest.findOne({ _id: requestId, organization: auth.user.id }).select('_id').lean();
      if (!request) return fail('Pickup request not found for your organization.', 404);
      verification = await PickupVerification.findOne({ request: requestId }).select('+code +token');
      if (!verification) {
        return fail('The donor has not marked this donation ready for pickup yet. Ask the donor to generate the pickup code first.', 409);
      }
      if (verification.status === 'used') return fail('This pickup was already verified. A pickup code works only once.', 409);
      if (verification.status === 'expired' || new Date(verification.expiresAt) <= new Date()) {
        await PickupVerification.updateOne({ _id: verification._id, status: 'active' }, { $set: { status: 'expired' } });
        await logActivity({ actor: auth.user, action: 'pickup.verify_failed', entityType: 'Donation', entityId: verification.donation, description: 'Pickup verification failed: code expired', meta: { reason: 'expired', requestId: String(verification.request) }, req });
        return fail('This pickup code has expired. Ask the donor to open Pickup Status and generate a new code.', 409);
      }
      if (verification.code !== code) {
        await logActivity({ actor: auth.user, action: 'pickup.verify_failed', entityType: 'Donation', entityId: verification.donation, description: 'Pickup verification failed: incorrect code', meta: { reason: 'wrong_code', requestId: String(verification.request) }, req });
        return fail('The pickup code is not correct. Check the 6-digit code shown by the donor.', 400, {
          fields: { code: 'The pickup code is not correct.' },
        });
      }
    }

    const now = new Date();
    if (verification.status === 'used') {
      return fail(`This pickup was already verified${verification.usedAt ? ` on ${formatDateTime(verification.usedAt)}` : ''}. A pickup code works only once.`, 409);
    }
    if (verification.status === 'revoked') return fail('This pickup code was cancelled. The donation is no longer available for pickup.', 409);
    if (verification.status === 'expired' || new Date(verification.expiresAt) <= now) {
      await PickupVerification.updateOne({ _id: verification._id, status: 'active' }, { $set: { status: 'expired' } });
      return fail('This pickup code has expired. Ask the donor to open Pickup Status and generate a new code.', 409);
    }

    // Atomic single-use claim.
    const claimed = await PickupVerification.findOneAndUpdate(
      {
        _id: verification._id,
        status: 'active',
        expiresAt: { $gt: now },
        ...(method === 'qr' ? { token } : { code }),
      },
      { $set: { status: 'used', usedAt: now, verifiedBy: auth.user.id, method } },
      { new: true }
    );
    if (!claimed) {
      const fresh = await PickupVerification.findById(verification._id).select('status usedAt').lean();
      if (fresh?.status === 'used') return fail('This pickup was already verified. A pickup code works only once.', 409);
      return fail('This pickup code is no longer valid. Refresh and try again.', 409);
    }

    const donation = await Donation.findOneAndUpdate(
      { _id: verification.donation, status: 'ready_for_pickup' },
      { $set: { status: 'picked_up', pickedUpAt: now } },
      { new: true }
    );
    if (!donation) {
      const fresh = await Donation.findById(verification.donation).select('status title').lean();
      // Never resurrect a code on a terminal donation; only restore it when the
      // donation is still genuinely awaiting pickup (transient inconsistency).
      if (fresh && ['accepted', 'ready_for_pickup'].includes(fresh.status)) {
        await PickupVerification.updateOne(
          { _id: verification._id, status: 'used' },
          { $set: { status: 'active', usedAt: null, verifiedBy: null } }
        );
      } else {
        await PickupVerification.updateOne(
          { _id: verification._id, status: 'used' },
          { $set: { status: 'revoked' } }
        );
      }
      if (fresh?.status === 'picked_up' || fresh?.status === 'completed') {
        return fail('This donation was already picked up. The pickup code cannot be used again.', 409);
      }
      return fail('This donation is not ready for pickup. Ask the donor to mark it ready first.', 409);
    }

    await DonationRequest.updateOne({ _id: verification.request }, { $set: { pickedUpAt: now } });

    await notify(verification.donor, {
      type: NOTIFICATION_TYPES.PICKUP_VERIFIED,
      title: 'Pickup verified',
      message: `${org.orgName} collected "${donation.title}" and the pickup was verified at ${formatDateTime(now)}.`,
      link: '/donor/pickups',
    });
    await notify(auth.user.id, {
      type: NOTIFICATION_TYPES.PICKUP_VERIFIED,
      title: 'Pickup verified — record distribution',
      message: `You verified pickup of "${donation.title}". Record the distribution once you hand the food to beneficiaries.`,
      link: '/welfare/distribution',
    });
    await logActivity({
      actor: auth.user,
      action: 'pickup.verify',
      entityType: 'Donation',
      entityId: donation._id,
      description: `${org.orgName} verified pickup of "${donation.title}" via ${method === 'qr' ? 'QR code' : '6-digit code'}`,
      meta: { method, requestId: String(verification.request) },
      req,
    });

    return ok({
      success: true,
      method,
      verifiedAt: now.toISOString(),
      verifiedBy: auth.user.name,
      donation: { _id: String(donation._id), title: donation.title, status: donation.status },
      requestId: String(verification.request),
      message: 'Pickup verified. The donation is now marked as picked up. Record the distribution when it is handed to beneficiaries.',
    });
  } catch (error) {
    return handleError(error);
  }
}
