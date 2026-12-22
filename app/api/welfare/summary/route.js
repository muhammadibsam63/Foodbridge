import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import WelfareOrganization from '@/models/WelfareOrganization';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import { requireUser, ok, fail, handleError } from '@/lib/api';
import { expireStaleDonations, expirePickupCodes } from '@/lib/lifecycle';
import { rankDonationsForOrganization } from '@/services/matchingService';
import { publicDonation, publicOrganization } from '@/lib/shapes';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

function monthKey(date) {
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Karachi' }).formatToParts(new Date(date));
  return `${parts.find((p) => p.type === 'year')?.value}-${parts.find((p) => p.type === 'month')?.value}`;
}

export async function GET() {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    await expireStaleDonations();
    await expirePickupCodes();

    const org = await WelfareOrganization.findOne({ user: auth.user.id }).lean();
    if (!org) return fail('Organization profile not found. Complete your profile first.', 404);

    const uid = new mongoose.Types.ObjectId(auth.user.id);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

    const [requestRows, trendRows, recentRequests, liveDonations, activeCodes] = await Promise.all([
      DonationRequest.aggregate([{ $match: { organization: uid } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      DonationRequest.aggregate([
        { $match: { organization: uid, createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              month: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'Asia/Karachi' } },
              status: '$status',
            },
            count: { $sum: 1 },
          },
        },
      ]),
      DonationRequest.find({ organization: uid })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('donation', 'title category imageUrl pickupArea pickupWindowEnd status quantity quantityUnit')
        .lean(),
      org.verificationStatus === 'approved'
        ? Donation.find({ status: { $in: ['available', 'requested'] }, pickupWindowEnd: { $gt: new Date() } })
            .sort({ createdAt: -1 })
            .limit(60)
            .lean()
        : [],
      PickupVerification.countDocuments({ organization: uid, status: 'active', expiresAt: { $gt: new Date() } }),
    ]);

    const byStatus = Object.fromEntries(requestRows.map((r) => [r._id, r.count]));

    const buckets = new Map();
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = monthKey(new Date(Date.UTC(d.getFullYear(), d.getMonth(), 15)));
      buckets.set(key, {
        month: key,
        label: new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1))),
        requests: 0,
        completed: 0,
      });
    }
    for (const row of trendRows) {
      const b = buckets.get(row._id.month);
      if (!b) continue;
      b.requests += row.count;
      if (row._id.status === 'completed') b.completed += row.count;
    }

    const recommendations =
      org.verificationStatus === 'approved'
        ? rankDonationsForOrganization(org, liveDonations, { limit: 3 }).map((r) => ({
            donation: publicDonation(r.donation),
            score: r.score,
            distanceKm: r.distanceKm,
            reasons: r.reasons,
          }))
        : [];

    return ok({
      organization: publicOrganization(org),
      stats: {
        totalRequests: requestRows.reduce((s, r) => s + r.count, 0),
        pendingRequests: byStatus.pending || 0,
        approvedRequests: byStatus.approved || 0,
        completedPickups: byStatus.completed || 0,
        rejectedRequests: byStatus.rejected || 0,
        activePickupCodes: activeCodes,
      },
      monthly: [...buckets.values()],
      recommendations,
      recentRequests: recentRequests.map((r) =>
        serialize({
          _id: r._id,
          status: r.status,
          requestedQuantity: r.requestedQuantity,
          createdAt: r.createdAt,
          donation: r.donation
            ? {
                _id: r.donation._id,
                title: r.donation.title,
                category: r.donation.category,
                imageUrl: r.donation.imageUrl,
                pickupArea: r.donation.pickupArea,
                pickupWindowEnd: r.donation.pickupWindowEnd,
                status: r.donation.status,
                quantity: r.donation.quantity,
                quantityUnit: r.donation.quantityUnit,
              }
            : null,
        })
      ),
    });
  } catch (error) {
    return handleError(error);
  }
}
