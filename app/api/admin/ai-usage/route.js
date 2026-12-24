import { connectDB } from '@/lib/mongodb';
import ActivityLog from '@/models/ActivityLog';
import { requireUser, ok, fail, handleError } from '@/lib/api';

export const dynamic = 'force-dynamic';

// AI usage from audit activity logs (ai.chat / ai.describe / ai.safety /
// ai.insights). Counts only — prompts and replies are never stored here.
export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  try {
    const { searchParams } = new URL(req.url);
    const days = Math.min(90, Math.max(1, parseInt(searchParams.get('days') || '30', 10) || 30));
    if (searchParams.get('days') && Number.isNaN(parseInt(searchParams.get('days'), 10))) {
      return fail('Invalid "days" value.', 422);
    }
    await connectDB();
    const since = new Date(Date.now() - days * 86400000);
    const match = { action: { $regex: '^ai\\.' }, createdAt: { $gte: since } };
    const [byAction, byDay, byRole, byFeature, total] = await Promise.all([
      ActivityLog.aggregate([{ $match: match }, { $group: { _id: '$action', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      ActivityLog.aggregate([
        { $match: match },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Karachi' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      ActivityLog.aggregate([{ $match: match }, { $group: { _id: '$actorRole', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      ActivityLog.aggregate([
        { $match: match },
        {
          $group: {
            _id: { $ifNull: ['$meta.feature', '$entityId'] },
            count: { $sum: 1 },
            successes: { $sum: { $cond: [{ $eq: ['$meta.success', true] }, 1, 0] } },
            avgLatencyMs: { $avg: '$meta.latencyMs' },
          },
        },
        { $sort: { count: -1 } },
      ]),
      ActivityLog.countDocuments(match),
    ]);
    return ok({
      rangeDays: days,
      total,
      byAction: byAction.map((r) => ({ action: r._id, count: r.count })),
      byDay: byDay.map((r) => ({ day: r._id, count: r.count })),
      byRole: byRole.map((r) => ({ role: r._id, count: r.count })),
      byFeature: byFeature.map((r) => ({
        feature: r._id || 'unknown',
        count: r.count,
        successes: r.successes,
        avgLatencyMs: r.avgLatencyMs ? Math.round(r.avgLatencyMs) : null,
      })),
      note: 'Counts derive from activity logs; AI calls before usage logging was added are not included.',
    });
  } catch (error) {
    return handleError(error);
  }
}
