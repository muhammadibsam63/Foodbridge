import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonorProfile from '@/models/DonorProfile';
import WelfareOrganization from '@/models/WelfareOrganization';
import DonationRequest from '@/models/DonationRequest';
import { getCurrentUser } from '@/lib/auth';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { donationSchema } from '@/lib/validation';
import { AREA_MAP } from '@/lib/constants';
import { canTransition, expireStaleDonations, statusHistoryEntry } from '@/lib/lifecycle';
import { logActivity } from '@/lib/activity';
import { fullDonation, publicDonation } from '@/lib/shapes';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);

    await connectDB();
    await expireStaleDonations();
    const donation = await Donation.findById(id).lean();
    if (!donation) return fail('Donation not found.', 404);

    const viewer = await getCurrentUser();
    const isOwner = viewer && String(donation.donor) === viewer.id;
    const isAdmin = viewer?.role === 'admin';
    const isLive = ['available', 'requested'].includes(donation.status) && new Date(donation.pickupWindowEnd) > new Date();

    const profile = await DonorProfile.findOne({ user: donation.donor }).select('donorType').lean();

    if (isOwner || isAdmin) {
      const [donorUser, requestsCount] = await Promise.all([
        Donation.db.model('User').findById(donation.donor).select('name email').lean(),
        DonationRequest.countDocuments({ donation: donation._id }),
      ]);
      return ok({
        donation: {
          ...fullDonation({ ...donation, donorName: donorUser?.name, donorType: profile?.donorType }),
          requestsCount,
        },
        viewer: { isOwner: !!isOwner, isAdmin: !!isAdmin, canRequest: false, alreadyRequested: false, requestStatus: null },
      });
    }

    const donorUser = await Donation.db.model('User').findById(donation.donor).select('name').lean();
    let org = null;
    let myRequest = null;
    if (viewer?.role === 'welfare') {
      org = await WelfareOrganization.findOne({ user: viewer.id }).select('verificationStatus').lean();
      myRequest = await DonationRequest.findOne({ donation: donation._id, organization: viewer.id }).select('status requestedQuantity').lean();
    }
    // Accepted organization = its request was approved/completed AND the
    // donation is not claimed by a different organization/request. The
    // fallback covers legacy rows where acceptedOrganization was never set:
    // without it the accepted org got a 404 here while its request and
    // pickup lists (keyed by organization=userId) showed the donation.
    const claimedByOther =
      (donation.acceptedOrganization && String(donation.acceptedOrganization) !== viewer?.id) ||
      (donation.acceptedRequest && myRequest && String(donation.acceptedRequest) !== String(myRequest._id));
    const isAcceptedOrg =
      viewer?.role === 'welfare' &&
      myRequest &&
      ['approved', 'completed'].includes(myRequest.status) &&
      !claimedByOther;
    if (!isLive && !isAcceptedOrg) return fail('Donation not found.', 404);

    const payload = {
      ...publicDonation({ ...donation, donorName: donorUser?.name, donorType: profile?.donorType }),
    };

    // Reveal the exact pickup address only to the organization whose request was accepted.
    if (isAcceptedOrg) {
      payload.pickupAddress = donation.pickupAddress;
      payload.lat = donation.lat;
      payload.lng = donation.lng;
    }

    return ok({
      donation: payload,
      viewer: {
        isOwner: false,
        isAdmin: false,
        // POST re-activates cancelled/rejected/expired requests, so those
        // organizations may request again; pending/approved/completed may not.
        canRequest: Boolean(
          isLive &&
            viewer &&
            viewer.role === 'welfare' &&
            org?.verificationStatus === 'approved' &&
            (!myRequest || ['cancelled', 'rejected', 'expired'].includes(myRequest.status))
        ),
        alreadyRequested: Boolean(myRequest),
        requestStatus: myRequest?.status || null,
        orgVerification: org?.verificationStatus || null,
        authenticated: Boolean(viewer),
        role: viewer?.role || null,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

// Donor edits a draft or available donation.
export async function PATCH(req, { params }) {
  const auth = await requireUser(['donor']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'donation-edit', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);

    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = donationSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    const existing = await Donation.findOne({ _id: id, donor: auth.user.id }).lean();
    if (!existing) return fail('Donation not found.', 404);
    if (!['draft', 'available'].includes(existing.status)) {
      return fail('Only draft or available donations can be edited. This donation already has requests or has been closed.', 409);
    }

    const area = AREA_MAP[data.pickupArea];
    const lat = data.lat ?? area?.lat ?? null;
    const lng = data.lng ?? area?.lng ?? null;
    const publishNow = data.action !== 'draft';

    const $set = {
      title: data.title,
      category: data.category,
      description: data.description,
      descriptionAiGenerated: !!data.descriptionAiGenerated,
      quantity: data.quantity,
      quantityRemaining: data.quantity,
      quantityUnit: data.quantityUnit,
      preparationAt: data.preparationAt,
      pickupWindowStart: data.pickupWindowStart,
      pickupWindowEnd: data.pickupWindowEnd,
      storageConditions: data.storageConditions,
      imageUrl: data.imageUrl || '',
      pickupAddress: data.pickupAddress,
      pickupArea: data.pickupArea,
      lat,
      lng,
      location: lat != null && lng != null ? { type: 'Point', coordinates: [lng, lat] } : undefined,
      specialInstructions: data.specialInstructions || '',
      allergens: data.allergens || [],
      packaging: data.packaging || '',
      preparedAt: data.preparedAt || data.preparationAt,
      handlingInstructions: data.handlingInstructions || '',
      qualityNotes: data.qualityNotes || '',
      safetyAcknowledged: true,
      status: publishNow ? 'available' : 'draft',
    };
    const nextStatus = $set.status;
    if (nextStatus !== existing.status && !canTransition(existing.status, nextStatus)) {
      return fail(`This donation cannot move from ${existing.status} to ${nextStatus}.`, 409);
    }
    if (publishNow && existing.status === 'draft') $set.publishedAt = new Date();

    const updated = await Donation.findOneAndUpdate(
      { _id: id, donor: auth.user.id, status: existing.status },
      nextStatus === existing.status
        ? { $set }
        : { $set, $push: { statusHistory: statusHistoryEntry(existing.status, nextStatus, auth.user, 'Edited by donor') } },
      { new: true, runValidators: true }
    );
    if (!updated) return fail('The donation changed before your edit was saved. Refresh and try again.', 409);

    await logActivity({
      actor: auth.user,
      action: existing.status === 'draft' && publishNow ? 'donation.publish' : 'donation.edit',
      entityType: 'Donation',
      entityId: updated._id,
      description: `Edited donation "${updated.title}"`,
      meta: { status: updated.status },
      req,
    });

    return ok({ donation: fullDonation(updated), message: publishNow ? 'Changes saved.' : 'Draft saved.' });
  } catch (error) {
    return handleError(error);
  }
}
