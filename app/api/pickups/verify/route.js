import { connectDB } from '@/lib/mongodb';
import PickupVerification from '@/models/PickupVerification';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import WelfareOrganization from '@/models/WelfareOrganization';
import VolunteerAssignment from '@/models/VolunteerAssignment';
import VolunteerProfile from '@/models/VolunteerProfile';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { verifyPickupSchema } from '@/lib/validation';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { transitionUpdate } from '@/lib/lifecycle';
import { getPlatformConfig } from '@/lib/settings';
import {
  isLegacyPickupRecord,
  isPickupLocked,
  legacyMigrationUpdate,
  nextAttemptState,
  tokenLookupHash,
  verifyPickupSecret,
} from '@/lib/pickupSecurity';
import { formatDateTime } from '@/utils/format';

const SECRET_FIELDS = '+code +token +codeHash +codeCipher +tokenHash +tokenCipher +tokenLookupHash';

// One-time pickup verification. The assigned welfare organization (or its
// bound volunteer) enters the donor's 6-digit code or opens the QR link.
// Codes/tokens are HMAC-hashed at rest and bound to donation+request+org+
// volunteer; legacy plaintext records dual-verify and migrate on touch.
// Wrong codes count toward a lockout; a used code can never replay (atomic
// status claim + audit log on every failure/replay attempt).
export async function POST(req) {
  const auth = await requireUser(
    ['welfare', 'volunteer'],
    'Only the assigned welfare organization can verify this pickup. Sign in with the welfare organization account whose request was accepted for this donation.'
  );
  if (auth.response) return auth.response;

  const limited = checkRate(req, 'pickup-verify', { limit: 20, windowMs: 10 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = verifyPickupSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { token, code, requestId } = parsed.data;
    const isVolunteer = auth.user.role === 'volunteer';

    await connectDB();
    let org = null;
    if (!isVolunteer) {
      org = await WelfareOrganization.findOne({ user: auth.user.id }).select('orgName verificationStatus').lean();
      if (!org || org.verificationStatus !== 'approved') {
        return fail('Only verified organizations can verify pickups.', 403);
      }
    } else {
      const profile = await VolunteerProfile.findOne({ user: auth.user.id }).select('status').lean();
      if (!profile || profile.status !== 'approved') {
        return fail('Only approved volunteers can verify pickups.', 403);
      }
    }

    let verification;
    let method = 'code';

    if (token) {
      method = 'qr';
      verification = await PickupVerification.findOne({
        $or: [{ tokenLookupHash: tokenLookupHash(token) }, { token }],
      }).select(SECRET_FIELDS);
      if (!verification) return fail('This QR code is not valid. Ask the donor to show a new pickup code.', 400);
      if (!isVolunteer && String(verification.organization) !== auth.user.id) {
        await logActivity({ actor: auth.user, action: 'pickup.verify_failed', entityType: 'Donation', entityId: verification.donation, description: 'Pickup verification failed: code belongs to another organization', meta: { reason: 'wrong_organization', requestId: String(verification.request) }, req });
        return fail('This pickup code belongs to another organization.', 403);
      }
      if (isVolunteer && String(verification.volunteer || '') !== auth.user.id) {
        return fail('This pickup is assigned to a different volunteer.', 403);
      }
      if (!verifyPickupSecret('token', token, verification)) {
        return fail('This QR code is not valid. Ask the donor to show a new pickup code.', 400);
      }
    } else {
      if (!requestId) return fail('Choose the accepted donation you are collecting.', 400);
      const requestQuery = isVolunteer ? { _id: requestId } : { _id: requestId, organization: auth.user.id };
      const request = await DonationRequest.findOne(requestQuery).select('_id organization').lean();
      if (!request) return fail('Pickup request not found for your organization.', 404);
      verification = await PickupVerification.findOne({ request: requestId }).select(SECRET_FIELDS);
      if (!verification) {
        return fail('The donor has not marked this donation ready for pickup yet. Ask the donor to generate the pickup code first.', 409);
      }
      if (isVolunteer) {
        const assignment = await VolunteerAssignment.findOne({
          request: requestId,
          volunteer: auth.user.id,
          status: { $nin: ['cancelled'] },
        }).select('_id').lean();
        if (!assignment || (verification.volunteer && String(verification.volunteer) !== auth.user.id)) {
          return fail('This pickup is assigned to a different volunteer.', 403);
        }
      }
      if (verification.status === 'used') {
        await logActivity({ actor: auth.user, action: 'pickup.replay_blocked', entityType: 'Donation', entityId: verification.donation, description: 'Pickup code replay blocked (already used)', meta: { requestId: String(verification.request) }, req });
        return fail('This pickup was already verified. A pickup code works only once.', 409);
      }
      if (verification.status === 'expired' || new Date(verification.expiresAt) <= new Date()) {
        await PickupVerification.updateOne({ _id: verification._id, status: 'active' }, { $set: { status: 'expired' } });
        await logActivity({ actor: auth.user, action: 'pickup.verify_failed', entityType: 'Donation', entityId: verification.donation, description: 'Pickup verification failed: code expired', meta: { reason: 'expired', requestId: String(verification.request) }, req });
        return fail('This pickup code has expired. Ask the donor to open Pickup Status and generate a new code.', 409);
      }
      if (isPickupLocked(verification)) {
        return fail(
          `Too many incorrect attempts. Pickup verification is locked until ${formatDateTime(verification.lockedUntil)}. The QR code still works, or ask the donor to generate a new code.`,
          429
        );
      }
      if (!verifyPickupSecret('code', code, verification)) {
        const config = await getPlatformConfig();
        const state = nextAttemptState(verification, { maxAttempts: config.pickupCodeMaxAttempts });
        await PickupVerification.updateOne(
          { _id: verification._id, status: 'active' },
          { $set: { attempts: state.attempts, lockedUntil: state.lockedUntil, lastAttemptAt: new Date() } }
        );
        await logActivity({ actor: auth.user, action: 'pickup.verify_failed', entityType: 'Donation', entityId: verification.donation, description: `Pickup verification failed: incorrect code (attempt ${state.attempts}${state.locked ? ', locked' : ''})`, meta: { reason: 'wrong_code', attempts: state.attempts, locked: state.locked, requestId: String(verification.request) }, req });
        if (state.locked) {
          return fail('Too many incorrect attempts. Pickup verification is locked for 15 minutes. The QR code still works, or ask the donor to generate a new code.', 429);
        }
        return fail(`The pickup code is not correct. ${state.remaining} attempt${state.remaining === 1 ? '' : 's'} remaining before lockout.`, 400, {
          fields: { code: 'The pickup code is not correct.' },
        });
      }
    }

    // Migrate legacy plaintext to hash+cipher before claiming.
    if (isLegacyPickupRecord(verification)) {
      const migration = legacyMigrationUpdate(verification);
      if (migration) await PickupVerification.updateOne({ _id: verification._id }, migration);
    }

    const now = new Date();
    if (verification.status === 'used') {
      await logActivity({ actor: auth.user, action: 'pickup.replay_blocked', entityType: 'Donation', entityId: verification.donation, description: 'Pickup QR replay blocked (already used)', meta: { requestId: String(verification.request) }, req });
      return fail(`This pickup was already verified${verification.usedAt ? ` on ${formatDateTime(verification.usedAt)}` : ''}. A pickup code works only once.`, 409);
    }
    if (verification.status === 'revoked') return fail('This pickup code was cancelled. The donation is no longer available for pickup.', 409);
    if (verification.status === 'expired' || new Date(verification.expiresAt) <= now) {
      await PickupVerification.updateOne({ _id: verification._id, status: 'active' }, { $set: { status: 'expired' } });
      return fail('This pickup code has expired. Ask the donor to open Pickup Status and generate a new code.', 409);
    }

    if (!org) {
      org = await WelfareOrganization.findOne({ user: verification.organization }).select('orgName').lean();
    }
    const orgName = org?.orgName || 'The organization';

    // Atomic single-use claim (status flip is the replay guard).
    const claimed = await PickupVerification.findOneAndUpdate(
      { _id: verification._id, status: 'active', expiresAt: { $gt: now } },
      { $set: { status: 'used', usedAt: now, verifiedBy: auth.user.id, method, attempts: 0, lockedUntil: null } },
      { new: true }
    );
    if (!claimed) {
      const fresh = await PickupVerification.findById(verification._id).select('status usedAt').lean();
      if (fresh?.status === 'used') return fail('This pickup was already verified. A pickup code works only once.', 409);
      return fail('This pickup code is no longer valid. Refresh and try again.', 409);
    }

    const donation = await Donation.findOneAndUpdate(
      { _id: verification.donation, status: 'ready_for_pickup' },
      transitionUpdate('ready_for_pickup', 'picked_up', auth.user, { pickedUpAt: now }, `Pickup verified via ${method}`),
      { new: true }
    );
    if (!donation) {
      const fresh = await Donation.findById(verification.donation).select('status title').lean();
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
      message: `${orgName} collected "${donation.title}" and the pickup was verified at ${formatDateTime(now)}.`,
      link: '/donor/pickups',
    });
    await notify(verification.organization, {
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
      description: `${orgName} verified pickup of "${donation.title}" via ${method === 'qr' ? 'QR code' : '6-digit code'}`,
      meta: { method, requestId: String(verification.request), volunteerId: verification.volunteer ? String(verification.volunteer) : null },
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
