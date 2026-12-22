import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import DonationRequest from '@/models/DonationRequest';
import Donation from '@/models/Donation';
import WelfareOrganization from '@/models/WelfareOrganization';
import PickupVerification from '@/models/PickupVerification';
import { requireUser, ok, fail, handleError } from '@/lib/api';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const { user } = auth;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Request not found.', 404);

    await connectDB();
    const request = await DonationRequest.findById(id).lean();
    if (!request) return fail('Request not found.', 404);

    const isOwnerDonor = user.role === 'donor' && String(request.donor) === user.id;
    const isOwnerOrg = user.role === 'welfare' && String(request.organization) === user.id;
    const isAdmin = user.role === 'admin';
    if (!isOwnerDonor && !isOwnerOrg && !isAdmin) return fail('Request not found.', 404);

    const [donation, org, verification] = await Promise.all([
      Donation.findById(request.donation).lean(),
      WelfareOrganization.findOne({ user: request.organization }).lean(),
      PickupVerification.findOne({ request: request._id }).select('status expiresAt usedAt').lean(),
    ]);

    const reveal = isAdmin || (isOwnerOrg && ['approved', 'completed'].includes(request.status));

    return ok({
      request: serialize({
        ...request,
        pickupContactPhone: isOwnerDonor && request.status === 'pending' ? undefined : request.pickupContactPhone,
        donation: donation
          ? {
              _id: donation._id,
              title: donation.title,
              category: donation.category,
              imageUrl: donation.imageUrl,
              quantity: donation.quantity,
              quantityUnit: donation.quantityUnit,
              pickupArea: donation.pickupArea,
              pickupWindowStart: donation.pickupWindowStart,
              pickupWindowEnd: donation.pickupWindowEnd,
              status: donation.status,
              specialInstructions: donation.specialInstructions,
              pickupAddress: reveal ? donation.pickupAddress : undefined,
              lat: reveal ? donation.lat : undefined,
              lng: reveal ? donation.lng : undefined,
            }
          : null,
        organization: org
          ? { orgName: org.orgName, area: org.area, capacityPerDay: org.capacityPerDay, foodTypes: org.foodTypes }
          : { orgName: request.organizationName },
        verification: verification || null,
      }),
    });
  } catch (error) {
    return handleError(error);
  }
}
