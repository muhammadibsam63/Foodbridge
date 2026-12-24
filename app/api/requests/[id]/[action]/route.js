import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import DonationRequest from '@/models/DonationRequest';
import Donation from '@/models/Donation';
import PickupVerification from '@/models/PickupVerification';
import Distribution from '@/models/Distribution';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { requestRespondSchema, completeDistributionSchema } from '@/lib/validation';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { generatePickupCode, randomToken } from '@/lib/auth';
import { notify, notifyMany } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { serialize } from '@/lib/serialize';
import { statusHistoryEntry, transitionUpdate } from '@/lib/lifecycle';
import { pickupSecretFields } from '@/lib/pickupSecurity';
import VolunteerAssignment from '@/models/VolunteerAssignment';

// If no pending requests remain on a donation that is marked "requested", make it available again.
async function syncDonationRequestedStatus(donationId, actor = null) {
  const pending = await DonationRequest.countDocuments({ donation: donationId, status: 'pending' });
  if (pending === 0) {
    await Donation.updateOne(
      { _id: donationId, status: 'requested' },
      transitionUpdate('requested', 'available', actor, {}, 'No pending requests remain')
    );
  }
}

async function respondToRequest(req, user, request, donation) {
  const { body, error } = await readJson(req);
  if (error) return error;
  const parsed = requestRespondSchema.safeParse(body);
  if (!parsed.success) return zodFail(parsed.error);
  const { action, note } = parsed.data;
  const now = new Date();
  const org = await WelfareOrganization.findOne({ user: request.organization }).select('orgName').lean();
  const orgName = org?.orgName || request.organizationName || 'The organization';

  if (action === 'reject') {
    const updated = await DonationRequest.findOneAndUpdate(
      { _id: request._id, status: 'pending' },
      { $set: { status: 'rejected', donorResponseNote: note || '', respondedAt: now } },
      { new: true }
    );
    if (!updated) return fail('This request is no longer pending. Refresh the page to see its latest status.', 409);

    await syncDonationRequestedStatus(donation._id, user);
    await notify(request.organization, {
      type: NOTIFICATION_TYPES.REQUEST_REJECTED,
      title: 'Request not accepted',
      message: `Your request for "${donation.title}" was not accepted.${note ? ` Donor note: ${note}` : ''}`,
      link: '/welfare/requests',
    });
    await logActivity({
      actor: user,
      action: 'request.reject',
      entityType: 'DonationRequest',
      entityId: request._id,
      description: `Rejected request from ${orgName} for "${donation.title}"`,
      req,
    });
    return ok({ request: serialize(updated), message: 'Request rejected. The organization was notified.' });
  }

  if (request.status !== 'pending') return fail('This request is no longer pending. Refresh the page to see its latest status.', 409);

  // Claim the donation first (atomic): only one accept can win, and no orphan
  // approved request is left behind if the donation can no longer be accepted.
  const donationUpdated = await Donation.findOneAndUpdate(
    {
      _id: donation._id,
      donor: user.id,
      status: { $in: ['available', 'requested'] },
      acceptedRequest: null,
      quantityRemaining: { $gte: request.requestedQuantity },
      pickupWindowEnd: { $gt: now },
    },
    {
      $set: {
        status: 'accepted',
        acceptedRequest: request._id,
        acceptedOrganization: request.organization,
        acceptedAt: now,
        quantityRemaining: Math.max(0, donation.quantity - request.requestedQuantity),
      },
      $push: { statusHistory: statusHistoryEntry(donation.status, 'accepted', user, 'Request accepted') },
    },
    { new: true }
  );
  if (!donationUpdated) {
    return fail('This donation can no longer be accepted. It may have expired, been cancelled, or already have an accepted request.', 409);
  }

  const accepted = await DonationRequest.findOneAndUpdate(
    { _id: request._id, status: 'pending' },
    { $set: { status: 'approved', donorResponseNote: note || '', respondedAt: now } },
    { new: true }
  );
  if (!accepted) {
    // Roll the donation claim back only if it is still ours.
    await Donation.updateOne(
      { _id: donation._id, acceptedRequest: request._id, status: 'accepted' },
      transitionUpdate('accepted', 'requested', user, { acceptedRequest: null, acceptedOrganization: null, acceptedAt: null, quantityRemaining: donation.quantity }, 'Accept rolled back')
    );
    return fail('This request is no longer pending. Refresh the page to see its latest status.', 409);
  }

  const others = await DonationRequest.find({
    donation: donation._id,
    _id: { $ne: request._id },
    status: 'pending',
  })
    .select('organization')
    .lean();

  await DonationRequest.updateMany(
    { donation: donation._id, _id: { $ne: request._id }, status: 'pending' },
    { $set: { status: 'rejected', respondedAt: now, donorResponseNote: 'Another request was accepted for this donation.' } }
  );
  await notifyMany(
    others.map((o) => o.organization),
    {
      type: NOTIFICATION_TYPES.REQUEST_REJECTED,
      title: 'Request not accepted',
      message: `Another organization was selected for "${donation.title}".`,
      link: '/welfare/requests',
    }
  );

  await notify(request.organization, {
    type: NOTIFICATION_TYPES.REQUEST_ACCEPTED,
    title: 'Request accepted',
    message: `Your request for "${donation.title}" was accepted. Pickup details are now visible in Accepted Donations and Pickup Management. You will get another notification when the donor marks it ready and generates the pickup code.`,
    link: '/welfare/accepted',
  });

  await logActivity({
    actor: user,
    action: 'request.accept',
    entityType: 'DonationRequest',
    entityId: request._id,
    description: `Accepted request from ${orgName} for "${donation.title}"`,
    meta: { requestedQuantity: request.requestedQuantity, autoRejected: others.length },
    req,
  });

  return ok({
    request: serialize(accepted),
    message: `Request accepted.${others.length ? ` ${others.length} other pending request${others.length === 1 ? ' was' : 's were'} closed automatically.` : ''} Next step: mark the donation ready for pickup.`,
  });
}

async function markReadyForPickup(req, user, request, donation) {
  const { body } = await readJson(req).catch(() => ({ body: {} }));
  const explicitRegenerate = body?.regenerate === true;
  const now = new Date();
  if (request.status !== 'approved') {
    return fail('Only an accepted request can be marked ready for pickup.', 409);
  }
  const graceEnd = new Date(donation.pickupWindowEnd).getTime() + 12 * 3600 * 1000;
  if (graceEnd <= now.getTime()) {
    return fail('The pickup window for this donation has ended. It can no longer be scheduled for pickup.', 409);
  }
  if (!['accepted', 'ready_for_pickup'].includes(donation.status)) {
    return fail('This donation is not in a state that can be marked ready for pickup.', 409);
  }

  if (donation.status === 'accepted') {
    const updated = await Donation.findOneAndUpdate(
      { _id: donation._id, status: 'accepted' },
      transitionUpdate('accepted', 'ready_for_pickup', user, { readyAt: now }, 'Marked ready for pickup'),
      { new: true }
    );
    if (!updated) {
      const fresh = await Donation.findById(donation._id).select('status').lean();
      if (fresh?.status !== 'ready_for_pickup') {
        return fail('This donation changed before it could be marked ready. Refresh and try again.', 409);
      }
    }
  }

  const existing = await PickupVerification.findOne({ request: request._id });
  if (existing && existing.status === 'used') return fail('This pickup was already verified.', 409);
  if (existing && existing.status === 'revoked') return fail('This pickup code was revoked because the donation was cancelled.', 409);
  if (existing && existing.status === 'active' && new Date(existing.expiresAt) > now && !explicitRegenerate) {
    return ok({
      success: true,
      regenerated: false,
      alreadyReady: true,
      expiresAt: new Date(existing.expiresAt).toISOString(),
      message: 'This donation is already ready for pickup. The existing pickup code and QR are still valid.',
    });
  }

  const code = generatePickupCode();
  const token = randomToken(20);
  const expiresAt = new Date(Math.min(graceEnd, now.getTime() + 48 * 3600 * 1000)); // never beyond pickup window + 12h grace
  // Bind the code/token to the currently assigned volunteer, if any.
  const assignment = await VolunteerAssignment.findOne({
    request: request._id,
    status: { $nin: ['cancelled', 'delivered'] },
  })
    .select('volunteer')
    .lean();
  const secretFields = pickupSecretFields({
    code,
    token,
    donationId: donation._id,
    requestId: request._id,
    organizationId: request.organization,
    volunteerId: assignment?.volunteer || null,
  });

  let regenerated = false;
  if (existing) {
    regenerated = true;
    const rotated = await PickupVerification.updateOne(
      { _id: existing._id, status: { $in: ['active', 'expired'] } },
      {
        $set: {
          donor: user.id,
          organization: request.organization,
          donation: donation._id,
          ...secretFields,
          status: 'active',
          issuedAt: now,
          expiresAt,
          usedAt: null,
          verifiedBy: null,
          method: 'code',
        },
      }
    );
    if (!rotated.modifiedCount) {
      return fail('This pickup changed before a new code could be generated. Refresh Pickup Status and try again.', 409);
    }
  } else {
    await PickupVerification.create({
      donation: donation._id,
      request: request._id,
      donor: user.id,
      organization: request.organization,
      ...secretFields,
      status: 'active',
      issuedAt: now,
      expiresAt,
    });
  }

  await DonationRequest.updateOne({ _id: request._id }, { $set: { readyAt: request.readyAt || now } });

  await notify(request.organization, {
    type: NOTIFICATION_TYPES.PICKUP_READY,
    title: regenerated ? 'New pickup code generated' : 'Donation ready for pickup',
    message: regenerated
      ? `The donor generated a new pickup code for "${donation.title}". The old code and QR no longer work. Collect it during the pickup window and enter the new 6-digit code or scan the new QR at handover.`
      : `"${donation.title}" is ready for pickup in ${donation.pickupArea}. Collect it during the pickup window and enter the donor's 6-digit code or scan the QR code at handover.`,
    link: '/welfare/pickups',
  });

  await logActivity({
    actor: user,
    action: 'pickup.ready',
    entityType: 'Donation',
    entityId: donation._id,
    description: `Marked "${donation.title}" ready for pickup`,
    meta: { requestId: String(request._id), regenerated },
    req,
  });

  return ok({
    success: true,
    regenerated,
    expiresAt: expiresAt.toISOString(),
    message: regenerated
      ? 'A new pickup code was generated. The old code no longer works.'
      : 'Donation marked ready for pickup. Show the pickup code or QR to the organization at handover.',
  });
}

async function cancelRequest(req, user, request) {
  const now = new Date();
  if (request.status !== 'pending') {
    return fail('Only pending requests can be withdrawn. To cancel an accepted pickup, ask the donor to cancel the donation.', 409);
  }
  const updated = await DonationRequest.findOneAndUpdate(
    { _id: request._id, organization: user.id, status: 'pending' },
    { $set: { status: 'cancelled', respondedAt: now, donorResponseNote: 'Cancelled by the organization.' } },
    { new: true }
  );
  if (!updated) return fail('This request is no longer pending. Refresh and try again.', 409);

  await syncDonationRequestedStatus(request.donation, user);
  const donation = await Donation.findById(request.donation).select('title').lean();
  await notify(request.donor, {
    type: NOTIFICATION_TYPES.REQUEST_CANCELLED,
    title: 'Request withdrawn',
    message: `${request.organizationName || 'An organization'} withdrew its request for "${donation?.title || 'your donation'}".`,
    link: '/donor/requests',
  });
  await logActivity({
    actor: user,
    action: 'request.cancel',
    entityType: 'DonationRequest',
    entityId: request._id,
    description: `Withdrew request for "${donation?.title || 'donation'}"`,
    req,
  });
  return ok({ request: serialize(updated), message: 'Request withdrawn.' });
}

async function completeDistribution(req, user, request) {
  const { body, error } = await readJson(req);
  if (error) return error;
  const parsed = completeDistributionSchema.safeParse(body);
  if (!parsed.success) return zodFail(parsed.error);
  const data = parsed.data;
  const now = new Date();

  if (request.status !== 'approved') {
    return fail('Only picked-up donations can be marked as distributed.', 409);
  }
  const donation = await Donation.findById(request.donation);
  if (!donation) return fail('Donation not found.', 404);
  if (donation.status !== 'picked_up') {
    return fail('Verify the pickup first. Distribution can only be recorded after pickup verification.', 409);
  }
  const distributionEvents = await Distribution.find({ donation: donation._id }).select('quantityDistributed').lean();
  if (distributionEvents.length) {
    const distributedTotal = distributionEvents.reduce((sum, e) => sum + (e.quantityDistributed || 0), 0);
    if (distributedTotal < request.requestedQuantity - 1e-9) {
      return fail(`Only ${distributedTotal} of ${request.requestedQuantity} ${donation.quantityUnit} have been recorded as distributed. Record the remaining distribution before completing.`, 409);
    }
  }

  const updatedRequest = await DonationRequest.findOneAndUpdate(
    { _id: request._id, status: 'approved' },
    {
      $set: {
        status: 'completed',
        completedAt: now,
        distributionNotes: data.distributionNotes || '',
        distributedCount: data.distributedCount ?? null,
      },
    },
    { new: true }
  );
  if (!updatedRequest) return fail('This request changed before distribution could be recorded. Refresh and try again.', 409);

  const updatedDonation = await Donation.findOneAndUpdate(
    { _id: donation._id, status: 'picked_up' },
    transitionUpdate('picked_up', 'completed', user, { completedAt: now }, 'Distribution recorded'),
    { new: true }
  );
  if (!updatedDonation) {
    await DonationRequest.updateOne(
      { _id: request._id, status: 'completed' },
      { $set: { status: 'approved', completedAt: null, distributionNotes: '', distributedCount: null } }
    );
    return fail('This donation changed before distribution could be recorded. Refresh and try again.', 409);
  }

  await notify(request.donor, {
    type: NOTIFICATION_TYPES.DONATION_COMPLETED,
    title: 'Donation completed',
    message: `"${donation.title}" was picked up and distributed by ${request.organizationName || 'the organization'}. Thank you for rescuing food.`,
    link: '/donor/history',
  });
  await logActivity({
    actor: user,
    action: 'donation.complete',
    entityType: 'Donation',
    entityId: donation._id,
    description: `Recorded distribution of "${donation.title}"`,
    meta: { distributedCount: data.distributedCount ?? null },
    req,
  });

  return ok({
    request: serialize(updatedRequest),
    donation: { _id: String(updatedDonation._id), status: updatedDonation.status },
    message: 'Distribution recorded. This donation is now complete.',
  });
}

export async function POST(req, { params }) {
  const { id, action } = await params;
  if (!mongoose.isValidObjectId(id)) return fail('Request not found.', 404);
  if (!['respond', 'ready', 'cancel', 'complete'].includes(action)) return fail('Unknown action.', 404);

  try {
    await connectDB();

    if (action === 'respond' || action === 'ready') {
      const auth = await requireUser(['donor']);
      if (auth.response) return auth.response;
      const limited = checkRate(req, `request-${action}`, { limit: 80, windowMs: 60 * 60 * 1000, key: auth.user.id });
      if (limited) return limited;

      const request = await DonationRequest.findOne({ _id: id, donor: auth.user.id });
      if (!request) return fail('Request not found.', 404);
      const donation = await Donation.findById(request.donation);
      if (!donation) return fail('Donation not found.', 404);

      return action === 'respond'
        ? respondToRequest(req, auth.user, request, donation)
        : markReadyForPickup(req, auth.user, request, donation);
    }

    const auth = await requireUser(['welfare']);
    if (auth.response) return auth.response;
    const limited = checkRate(req, `request-${action}`, { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
    if (limited) return limited;

    const request = await DonationRequest.findOne({ _id: id, organization: auth.user.id });
    if (!request) return fail('Request not found.', 404);

    return action === 'cancel' ? cancelRequest(req, auth.user, request) : completeDistribution(req, auth.user, request);
  } catch (error) {
    return handleError(error);
  }
}
