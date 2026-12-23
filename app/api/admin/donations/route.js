import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import DonationRequest from '@/models/DonationRequest';
import { requireUser, ok, handleError, escapeRegex, parsePagination } from '@/lib/api';
import { DONATION_STATUSES } from '@/lib/constants';
import { expireStaleDonations } from '@/lib/lifecycle';
import { fullDonation } from '@/lib/shapes';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    await expireStaleDonations();

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 10, maxLimit: 50 });
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const area = searchParams.get('area');
    const q = (searchParams.get('q') || '').trim().slice(0, 80);

    const query = {};
    if (status && DONATION_STATUSES.includes(status)) query.status = status;
    if (category) query.category = category;
    if (area) query.pickupArea = area;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      query.$or = [{ title: rx }, { pickupArea: rx }, { description: rx }];
    }

    const [docs, total, statusRows] = await Promise.all([
      Donation.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Donation.countDocuments(query),
      Donation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const userIds = [...new Set([...docs.map((d) => String(d.donor)), ...docs.filter((d) => d.acceptedOrganization).map((d) => String(d.acceptedOrganization))])];
    const users = await User.find({ _id: { $in: userIds } }).select('name email').lean();
    const userMap = new Map(users.map((u) => [String(u._id), u]));
    const orgProfiles = await WelfareOrganization.find({ user: { $in: userIds } }).select('user orgName').lean();
    const orgNameMap = new Map(orgProfiles.map((o) => [String(o.user), o.orgName]));
    const requestCounts = await DonationRequest.aggregate([
      { $match: { donation: { $in: docs.map((d) => d._id) } } },
      { $group: { _id: '$donation', count: { $sum: 1 } } },
    ]);
    const requestCountMap = new Map(requestCounts.map((r) => [String(r._id), r.count]));

    return ok({
      donations: docs.map((d) => ({
        ...fullDonation(d),
        donorName: userMap.get(String(d.donor))?.name || 'Unknown donor',
        donorEmail: userMap.get(String(d.donor))?.email || '',
        acceptedOrganizationName: d.acceptedOrganization ? orgNameMap.get(String(d.acceptedOrganization)) || userMap.get(String(d.acceptedOrganization))?.name || '' : '',
        requestsCount: requestCountMap.get(String(d._id)) || 0,
      })),
      statusCounts: Object.fromEntries(statusRows.map((r) => [r._id, r.count])),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return handleError(error);
  }
}
