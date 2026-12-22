import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import { requireUser, ok, handleError, escapeRegex, parsePagination } from '@/lib/api';
import { DONATION_STATUSES } from '@/lib/constants';
import { expireStaleDonations } from '@/lib/lifecycle';
import { fullDonation } from '@/lib/shapes';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireUser(['donor']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    await expireStaleDonations();

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 8, maxLimit: 50 });
    const q = (searchParams.get('q') || '').trim().slice(0, 80);
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const view = searchParams.get('view');
    const ACTIVE_STATUSES = ['draft', 'available', 'requested', 'accepted', 'ready_for_pickup', 'picked_up'];
    const CLOSED_STATUSES = ['completed', 'cancelled', 'rejected', 'expired'];

    const query = { donor: auth.user.id };
    if (view === 'history') {
      query.status = status && CLOSED_STATUSES.includes(status) ? status : { $in: CLOSED_STATUSES };
    } else if (status && DONATION_STATUSES.includes(status)) {
      query.status = status;
    } else if (view === 'active') {
      query.status = { $in: ACTIVE_STATUSES };
    }
    if (category) query.category = category;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      query.$or = [{ title: rx }, { description: rx }, { pickupArea: rx }];
    }

    const [docs, total, pendingRows] = await Promise.all([
      Donation.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Donation.countDocuments(query),
      DonationRequest.aggregate([
        { $match: { donor: new mongoose.Types.ObjectId(auth.user.id), status: 'pending' } },
        { $group: { _id: '$donation', count: { $sum: 1 } } },
      ]),
    ]);

    const pendingMap = new Map(pendingRows.map((r) => [String(r._id), r.count]));

    return ok({
      donations: docs.map((d) => ({ ...fullDonation(d), pendingRequestsCount: pendingMap.get(String(d._id)) || 0 })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return handleError(error);
  }
}
