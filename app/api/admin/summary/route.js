import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import ActivityLog from '@/models/ActivityLog';
import { requireUser, ok, handleError } from '@/lib/api';
import { expireStaleDonations } from '@/lib/lifecycle';
import { getMonthlyTrend } from '@/services/analyticsService';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    await expireStaleDonations();
    const now = new Date();

    const [
      donors,
      organizations,
      approvedOrganizations,
      pendingVerifications,
      suspendedUsers,
      activeDonations,
      availableDonations,
      completedDonations,
      pendingRequests,
      totalDonations,
      monthly,
      recentActivity,
      pendingOrgs,
    ] = await Promise.all([
      User.countDocuments({ role: 'donor' }),
      WelfareOrganization.countDocuments(),
      WelfareOrganization.countDocuments({ verificationStatus: 'approved' }),
      WelfareOrganization.countDocuments({ verificationStatus: 'pending' }),
      User.countDocuments({ status: 'suspended' }),
      Donation.countDocuments({
        status: { $in: ['available', 'requested', 'accepted', 'ready_for_pickup'] },
        pickupWindowEnd: { $gt: now },
      }),
      Donation.countDocuments({ status: { $in: ['available', 'requested'] }, pickupWindowEnd: { $gt: now } }),
      Donation.countDocuments({ status: 'completed' }),
      DonationRequest.countDocuments({ status: 'pending' }),
      Donation.countDocuments({ status: { $ne: 'draft' } }),
      getMonthlyTrend({ months: 6 }),
      ActivityLog.find().sort({ createdAt: -1 }).limit(8).lean(),
      WelfareOrganization.find({ verificationStatus: 'pending' }).sort({ createdAt: 1 }).limit(5).populate('user', 'name email').lean(),
    ]);

    return ok({
      stats: {
        donors,
        organizations,
        approvedOrganizations,
        pendingVerifications,
        suspendedUsers,
        activeDonations,
        availableDonations,
        completedDonations,
        pendingRequests,
        totalDonations,
      },
      monthly,
      recentActivity: serialize(recentActivity),
      pendingOrganizations: pendingOrgs.map((o) =>
        serialize({
          _id: o._id,
          orgName: o.orgName,
          area: o.area,
          capacityPerDay: o.capacityPerDay,
          foodTypes: o.foodTypes,
          submittedAt: o.submittedAt || o.createdAt,
          contactPerson: o.contactPerson,
          email: o.user?.email || '',
        })
      ),
    });
  } catch (error) {
    return handleError(error);
  }
}
