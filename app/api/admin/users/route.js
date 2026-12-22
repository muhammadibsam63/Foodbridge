import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import DonorProfile from '@/models/DonorProfile';
import WelfareOrganization from '@/models/WelfareOrganization';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import { requireUser, ok, handleError, escapeRegex, parsePagination } from '@/lib/api';
import { ROLES } from '@/lib/constants';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 10, maxLimit: 50 });
    const role = searchParams.get('role');
    const status = searchParams.get('status');
    const q = (searchParams.get('q') || '').trim().slice(0, 80);

    const query = {};
    if (role && Object.values(ROLES).includes(role)) query.role = role;
    if (status && ['active', 'suspended'].includes(status)) query.status = status;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      query.$or = [{ name: rx }, { email: rx }];
    }

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(query),
    ]);

    const ids = users.map((u) => u._id);
    const [profiles, orgs, donationCounts, requestCounts] = await Promise.all([
      DonorProfile.find({ user: { $in: ids } }).lean(),
      WelfareOrganization.find({ user: { $in: ids } }).lean(),
      Donation.aggregate([
        { $match: { donor: { $in: ids } } },
        {
          $group: {
            _id: '$donor',
            total: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          },
        },
      ]),
      DonationRequest.aggregate([
        { $match: { organization: { $in: ids }, status: { $in: ['approved', 'completed'] } } },
        { $group: { _id: '$organization', total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
      ]),
    ]);

    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));
    const orgMap = new Map(orgs.map((o) => [String(o.user), o]));
    const donationMap = new Map(donationCounts.map((c) => [String(c._id), c]));
    const requestMap = new Map(requestCounts.map((c) => [String(c._id), c]));

    const shaped = users.map((u) => {
      const profile = profileMap.get(String(u._id));
      const org = orgMap.get(String(u._id));
      const dStats = donationMap.get(String(u._id));
      const rStats = requestMap.get(String(u._id));
      return serialize({
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        suspendedReason: u.suspendedReason || '',
        suspendedAt: u.suspendedAt || null,
        emailVerified: !!u.emailVerified,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt || null,
        donorProfile: profile
          ? { donorType: profile.donorType, phone: profile.phone, area: profile.area, address: profile.address }
          : null,
        organization: org
          ? {
              _id: String(org._id),
              orgName: org.orgName,
              area: org.area,
              capacityPerDay: org.capacityPerDay,
              verificationStatus: org.verificationStatus,
            }
          : null,
        stats:
          u.role === 'donor'
            ? { donations: dStats?.total || 0, completed: dStats?.completed || 0 }
            : u.role === 'welfare'
              ? { approvedRequests: rStats?.total || 0, completedPickups: rStats?.completed || 0 }
              : null,
      });
    });

    return ok({ users: shaped, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    return handleError(error);
  }
}
