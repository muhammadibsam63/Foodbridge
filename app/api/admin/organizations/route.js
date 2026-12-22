import { connectDB } from '@/lib/mongodb';
import WelfareOrganization from '@/models/WelfareOrganization';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import { requireUser, ok, handleError, escapeRegex, parsePagination } from '@/lib/api';
import { expireStaleDonations } from '@/lib/lifecycle';
import { fullOrganization } from '@/lib/shapes';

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
    const q = (searchParams.get('q') || '').trim().slice(0, 80);

    const query = {};
    if (status && ['pending', 'approved', 'rejected'].includes(status)) query.verificationStatus = status;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      query.$or = [{ orgName: rx }, { regNumber: rx }, { area: rx }, { contactPerson: rx }];
    }

    const [orgs, total] = await Promise.all([
      WelfareOrganization.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email status emailVerified createdAt')
        .lean(),
      WelfareOrganization.countDocuments(query),
    ]);

    const userIds = orgs.map((o) => o.user?._id).filter(Boolean);
    const [completedRows, activeCodeRows] = await Promise.all([
      DonationRequest.aggregate([
        { $match: { organization: { $in: userIds }, status: 'completed' } },
        { $group: { _id: '$organization', count: { $sum: 1 } } },
      ]),
      PickupVerification.aggregate([
        { $match: { organization: { $in: userIds }, status: 'active', expiresAt: { $gt: new Date() } } },
        { $group: { _id: '$organization', count: { $sum: 1 } } },
      ]),
    ]);
    const completedMap = new Map(completedRows.map((r) => [String(r._id), r.count]));
    const activeMap = new Map(activeCodeRows.map((r) => [String(r._id), r.count]));

    return ok({
      organizations: orgs.map((o) => ({
        ...fullOrganization(o),
        completedPickups: completedMap.get(String(o.user?._id)) || 0,
        activePickupCodes: activeMap.get(String(o.user?._id)) || 0,
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return handleError(error);
  }
}
