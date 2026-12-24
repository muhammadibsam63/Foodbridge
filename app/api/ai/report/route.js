import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, readJson, handleError, checkRate } from '@/lib/api';
import { categoryLabel } from '@/lib/constants';
import { generatePeriodReport } from '@/services/aiService';
import { logActivity } from '@/lib/activity';

export const dynamic = 'force-dynamic';

// Weekly/monthly admin report from real recorded aggregates. The report body
// is deterministic; AI (when configured) only adds a narrative restating the
// same numbers, otherwise mode:'basic' with the deterministic headline.
async function periodStats(from, to) {
  const created = { createdAt: { $gte: from, $lt: to } };
  const [donationStatus, quantityByUnit, topCategories, topAreas, requestStatus, verifiedPickups, newUsers, newOrganizations] =
    await Promise.all([
      Donation.aggregate([
        { $match: { ...created, status: { $ne: 'draft' } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Donation.aggregate([
        { $match: { status: 'completed', completedAt: { $gte: from, $lt: to } } },
        { $group: { _id: '$quantityUnit', total: { $sum: '$quantity' }, count: { $sum: 1 } } },
      ]),
      Donation.aggregate([
        { $match: { ...created, status: { $ne: 'draft' } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      Donation.aggregate([
        { $match: { ...created, status: { $ne: 'draft' } } },
        {
          $group: {
            _id: '$pickupArea',
            donations: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          },
        },
        { $sort: { donations: -1 } },
        { $limit: 5 },
      ]),
      DonationRequest.aggregate([
        { $match: created },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      PickupVerification.countDocuments({ status: 'used', usedAt: { $gte: from, $lt: to } }),
      User.countDocuments(created),
      WelfareOrganization.countDocuments(created),
    ]);

  const byStatus = Object.fromEntries(donationStatus.map((r) => [r._id, r.count]));
  const requestsByStatus = Object.fromEntries(requestStatus.map((r) => [r._id, r.count]));
  return {
    donations: donationStatus.reduce((s, r) => s + r.count, 0),
    completed: byStatus.completed || 0,
    expired: byStatus.expired || 0,
    cancelled: byStatus.cancelled || 0,
    byStatus,
    quantityByUnit: quantityByUnit.map((r) => ({
      unit: r._id,
      total: Math.round(r.total * 10) / 10,
      count: r.count,
    })),
    requests: requestStatus.reduce((s, r) => s + r.count, 0),
    requestsByStatus,
    requestsApprovedOrCompleted: (requestsByStatus.approved || 0) + (requestsByStatus.completed || 0),
    requestsPending: requestsByStatus.pending || 0,
    verifiedPickups,
    topCategories: topCategories.map((r) => ({ category: r._id, label: categoryLabel(r._id), count: r.count })),
    topAreas: topAreas.map((r) => ({ area: r._id || 'Unknown', donations: r.donations, completed: r.completed })),
    newUsers,
    newOrganizations,
  };
}

export async function POST(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'ai-report', { limit: 10, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const period = body.period === 'monthly' ? 'monthly' : body.period === 'weekly' || !body.period ? 'weekly' : null;
    if (!period) return fail('Period must be "weekly" or "monthly".', 422);

    await connectDB();
    const days = period === 'monthly' ? 30 : 7;
    const to = new Date();
    const from = new Date(to.getTime() - days * 86400000);
    const prevFrom = new Date(from.getTime() - days * 86400000);

    const [current, previous, pendingVerifications] = await Promise.all([
      periodStats(from, to),
      periodStats(prevFrom, from),
      WelfareOrganization.countDocuments({ verificationStatus: 'pending' }),
    ]);
    current.pendingVerifications = pendingVerifications;

    const stats = {
      period,
      range: { from: from.toISOString(), to: to.toISOString(), days },
      current,
      previous,
    };
    const result = await generatePeriodReport(stats, { actor: auth.user, req });

    await logActivity({
      actor: auth.user,
      action: 'ai.report',
      entityType: 'Report',
      entityId: period,
      description: `Generated ${period} report (${result.mode} mode)`,
      req,
    });

    return ok({
      period,
      range: stats.range,
      stats: { current, previous },
      report: result.report,
      narrative: result.narrative,
      mode: result.mode,
      aiUsed: result.aiUsed,
      provider: result.provider,
      model: result.model,
      label: result.label,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return handleError(error);
  }
}
