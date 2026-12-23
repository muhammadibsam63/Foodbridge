import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Review from '@/models/Review';
import Donation from '@/models/Donation';
import VolunteerAssignment from '@/models/VolunteerAssignment';
import User from '@/models/User';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logAudit, reviewCreateSchema, shapeReview } from '@/lib/volunteer';

export const dynamic = 'force-dynamic';

// Reviews for a donation. Only participants of a picked-up/completed
// donation can review (donor, receiving organization, or the volunteer who
// delivered it), one review per person per donation. The reviewee is derived
// server-side. GET requires sign-in and supports ?donationId=, ?revieweeId=
// (profile ratings), or no filter for the signed-in user's own reviews.

async function shapeReviews(reviews) {
  const reviewerIds = [...new Set(reviews.map((r) => String(r.reviewer)))];
  const donationIds = [...new Set(reviews.map((r) => String(r.donation)))];
  const [users, donations] = await Promise.all([
    User.find({ _id: { $in: reviewerIds } }).select('name').lean(),
    Donation.find({ _id: { $in: donationIds } }).select('title').lean(),
  ]);
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const donationMap = new Map(donations.map((d) => [String(d._id), d]));
  return reviews.map((r) => shapeReview(r, userMap.get(String(r.reviewer)), donationMap.get(String(r.donation))));
}

function summarize(reviews) {
  const count = reviews.length;
  const averageRating = count ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : null;
  return { count, averageRating };
}

export async function GET(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const donationId = searchParams.get('donationId');
    const revieweeId = searchParams.get('revieweeId');

    const query = {};
    if (donationId) {
      if (!mongoose.isValidObjectId(donationId)) return fail('Donation not found.', 404);
      query.donation = donationId;
    } else if (revieweeId) {
      if (!mongoose.isValidObjectId(revieweeId)) return fail('User not found.', 404);
      query.reviewee = revieweeId;
    } else {
      query.reviewer = auth.user.id;
    }

    const reviews = await Review.find(query).sort({ createdAt: -1 }).limit(100).lean();
    return ok({ reviews: await shapeReviews(reviews), summary: summarize(reviews) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req) {
  const auth = await requireUser(['donor', 'welfare', 'volunteer']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'review-create', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = reviewCreateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { donationId, rating, comment } = parsed.data;

    await connectDB();
    const donation = await Donation.findById(donationId).lean();
    if (!donation) return fail('Donation not found.', 404);
    if (!['picked_up', 'completed'].includes(donation.status)) {
      return fail('Reviews open after the food has been picked up.', 409);
    }

    const isDonor = String(donation.donor) === auth.user.id;
    const isOrganization = donation.acceptedOrganization && String(donation.acceptedOrganization) === auth.user.id;
    let assignment = null;
    if (!isDonor && !isOrganization && auth.user.role === 'volunteer') {
      assignment = await VolunteerAssignment.findOne({
        donation: donation._id,
        volunteer: auth.user.id,
        status: { $in: ['collected', 'delivered'] },
      }).lean();
    }
    if (!isDonor && !isOrganization && !assignment) {
      return fail('Only people who took part in this donation can review it.', 403);
    }

    const reviewee = isDonor ? donation.acceptedOrganization : isOrganization ? donation.donor : donation.acceptedOrganization;
    if (!reviewee || String(reviewee) === auth.user.id) {
      return fail('There is no other participant to review for this donation yet.', 409);
    }

    let review;
    try {
      review = await Review.create({
        donation: donation._id,
        request: donation.acceptedRequest || assignment?.request || null,
        reviewer: auth.user.id,
        reviewerRole: auth.user.role,
        reviewee,
        rating,
        comment: comment || '',
      });
    } catch (createError) {
      if (createError?.code === 11000) {
        return fail('You have already reviewed this donation.', 409);
      }
      throw createError;
    }

    const revieweeUser = await User.findById(reviewee).select('role').lean();
    const link =
      revieweeUser?.role === 'donor' ? '/donor/history' : revieweeUser?.role === 'volunteer' ? '/volunteer' : '/welfare';
    await notify(reviewee, {
      type: NOTIFICATION_TYPES.ACCOUNT,
      title: 'New review received',
      message: `${auth.user.name} rated the "${donation.title}" donation ${rating}/5.${comment ? ` "${comment.slice(0, 160)}"` : ''}`,
      link,
    });

    await logAudit({
      actor: auth.user,
      action: 'review.create',
      entityType: 'Review',
      entityId: review._id,
      description: `Reviewed "${donation.title}" (${rating}/5)`,
      meta: { donationId: String(donation._id), revieweeId: String(reviewee), rating },
      req,
    });

    const [shaped] = await shapeReviews([review.toObject()]);
    return ok({ review: shaped, message: 'Thank you — your review was saved.' }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
