import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { requestCreateSchema } from '@/lib/validation';
import { NOTIFICATION_TYPES, unitLabel } from '@/lib/constants';
import { expireStaleDonations, statusHistoryEntry } from '@/lib/lifecycle';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

// Welfare organization requests a donation.
export async function POST(req, { params }) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'request-create', { limit: 40, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);

    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = requestCreateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    await expireStaleDonations();

    const org = await WelfareOrganization.findOne({ user: auth.user.id }).lean();
    if (!org) return fail('Complete your organization profile before requesting food.', 403);
    if (org.verificationStatus !== 'approved') {
      return fail(
        org.verificationStatus === 'pending'
          ? 'Your organization is waiting for admin verification. You can request food once you are approved.'
          : 'Your organization verification was rejected. Update your profile and resubmit it for review.',
        403
      );
    }

    const donation = await Donation.findById(id).lean();
    if (!donation) return fail('Donation not found.', 404);
    if (!['available', 'requested'].includes(donation.status) || new Date(donation.pickupWindowEnd) <= new Date()) {
      return fail('This donation is no longer available to request.', 409);
    }
    const remaining = donation.quantityRemaining ?? donation.quantity;
    if (data.requestedQuantity > remaining) {
      return fail('Requested quantity is more than the quantity still available.', 422, {
        fields: { requestedQuantity: `This donation has ${remaining} ${unitLabel(donation.quantityUnit)} available.` },
      });
    }

    let request;
    let reactivatedFrom = null;
    const previous = await DonationRequest.findOne({ donation: donation._id, organization: auth.user.id });
    if (previous && ['cancelled', 'rejected', 'expired'].includes(previous.status)) {
      reactivatedFrom = previous.status;
      request = await DonationRequest.findOneAndUpdate(
        { _id: previous._id, status: previous.status },
        {
          $set: {
            donor: donation.donor,
            organizationName: org.orgName,
            requestedQuantity: data.requestedQuantity,
            collectionNotes: data.collectionNotes || '',
            pickupContactName: data.pickupContactName,
            pickupContactPhone: data.pickupContactPhone,
            vehicleType: data.vehicleType || '',
            status: 'pending',
            donorResponseNote: '',
            respondedAt: null,
            readyAt: null,
            pickedUpAt: null,
            completedAt: null,
          },
        },
        { new: true }
      );
      if (!request) return fail('Your organization already sent a request for this donation. Check "My Requests" for its status.', 409);
    } else {
      try {
        request = await DonationRequest.create({
        donation: donation._id,
        donor: donation.donor,
        organization: auth.user.id,
        organizationName: org.orgName,
        requestedQuantity: data.requestedQuantity,
        collectionNotes: data.collectionNotes || '',
        pickupContactName: data.pickupContactName,
        pickupContactPhone: data.pickupContactPhone,
        vehicleType: data.vehicleType || '',
          status: 'pending',
        });
      } catch (createError) {
        if (createError?.code === 11000) {
          return fail('Your organization already sent a request for this donation. Check "My Requests" for its status.', 409);
        }
        throw createError;
      }
    }

    // Atomically mark the donation as requested. If it was accepted or cancelled in the meantime, undo.
    const marked = await Donation.findOneAndUpdate(
      { _id: donation._id, status: { $in: ['available', 'requested'] }, pickupWindowEnd: { $gt: new Date() } },
      donation.status === 'available'
        ? { $set: { status: 'requested' }, $push: { statusHistory: statusHistoryEntry('available', 'requested', auth.user, 'First request received') } }
        : { $set: { status: 'requested' } },
      { new: true }
    );
    if (!marked) {
      // Undo only what this call created: a re-activated historical request
      // goes back to its previous status instead of being deleted.
      if (reactivatedFrom) {
        await DonationRequest.updateOne({ _id: request._id, status: 'pending' }, { $set: { status: reactivatedFrom } });
      } else {
        await DonationRequest.deleteOne({ _id: request._id });
      }
      return fail('This donation is no longer available to request.', 409);
    }

    await notify(donation.donor, {
      type: NOTIFICATION_TYPES.REQUEST_NEW,
      title: 'New donation request',
      message: `${org.orgName} requested ${data.requestedQuantity} ${unitLabel(donation.quantityUnit, true)} of "${donation.title}". Review it in Incoming Requests.`,
      link: '/donor/requests',
    });

    await logActivity({
      actor: auth.user,
      action: 'request.create',
      entityType: 'DonationRequest',
      entityId: request._id,
      description: `${org.orgName} requested "${donation.title}" (${data.requestedQuantity} ${unitLabel(donation.quantityUnit, true)})`,
      meta: { donationId: String(donation._id) },
      req,
    });

    return ok({ request: serialize(request), message: 'Request sent. The donor will review it and you will get a notification.' }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

// Donor (owner) or admin lists requests for one donation.
export async function GET(req, { params }) {
  const auth = await requireUser(['donor', 'admin']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);

    await connectDB();
    const donation = await Donation.findById(id).select('donor title status').lean();
    if (!donation) return fail('Donation not found.', 404);
    if (auth.user.role !== 'admin' && String(donation.donor) !== auth.user.id) return fail('Donation not found.', 404);

    const requests = await DonationRequest.find({ donation: id }).sort({ createdAt: -1 }).lean();
    const orgIds = [...new Set(requests.map((r) => String(r.organization)))];
    const orgs = await WelfareOrganization.find({ user: { $in: orgIds } }).lean();
    const orgMap = new Map(orgs.map((o) => [String(o.user), o]));

    const shaped = requests.map((r) => {
      const org = orgMap.get(String(r.organization));
      const revealPhone = auth.user.role === 'admin' || ['approved', 'completed'].includes(r.status);
      const base = serialize(r);
      if (!revealPhone) delete base.pickupContactPhone;
      return {
        ...base,
        organization: org
          ? serialize({
              orgName: org.orgName,
              area: org.area,
              capacityPerDay: org.capacityPerDay,
              foodTypes: org.foodTypes,
              verificationStatus: org.verificationStatus,
              phone: revealPhone ? r.pickupContactPhone : undefined,
            })
          : null,
      };
    });

    return ok({ requests: shaped, donation: serialize({ _id: donation._id, title: donation.title, status: donation.status }) });
  } catch (error) {
    return handleError(error);
  }
}
