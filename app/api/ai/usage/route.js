import { connectDB } from '@/lib/mongodb';
import ActivityLog from '@/models/ActivityLog';
import { requireUser, ok, handleError, checkRate } from '@/lib/api';
import { aiStatus } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

// Admin view of AI usage recorded in ActivityLog (action 'ai.usage'):
// provider/model/latency/success per feature. No keys or prompt content are
// stored or returned.
export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'ai-usage', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { searchParams } = new URL(req.url);
    const days = Math.min(90, Math.max(1, parseInt(searchParams.get('days') || '30', 10) || 30));
    const since = new Date(Date.now() - days * 86400000);

    await connectDB();
    const [byFeature, recent] = await Promise.all([
      ActivityLog.aggregate([
        { $match: { action: 'ai.usage', createdAt: { $gte: since } } },
        {
          $group: {
            _id: {
              feature: '$meta.feature',
              provider: '$meta.provider',
              model: '$meta.model',
              success: '$meta.success',
            },
            calls: { $sum: 1 },
            avgLatencyMs: { $avg: '$meta.latencyMs' },
            lastAt: { $max: '$createdAt' },
          },
        },
        { $sort: { calls: -1 } },
      ]),
      ActivityLog.find({ action: 'ai.usage', createdAt: { $gte: since } })
        .sort({ createdAt: -1 })
        .limit(25)
        .select('actorName actorRole meta createdAt')
        .lean(),
    ]);

    const rows = byFeature.map((r) => ({
      feature: r._id.feature || 'unknown',
      provider: r._id.provider || null,
      model: r._id.model || null,
      success: Boolean(r._id.success),
      calls: r.calls,
      avgLatencyMs: r.avgLatencyMs == null ? null : Math.round(r.avgLatencyMs),
      lastAt: r.lastAt,
    }));
    const totalCalls = rows.reduce((s, r) => s + r.calls, 0);
    const successfulCalls = rows.filter((r) => r.success).reduce((s, r) => s + r.calls, 0);

    return ok({
      ai: aiStatus(),
      days,
      totals: {
        calls: totalCalls,
        successful: successfulCalls,
        failed: totalCalls - successfulCalls,
        successRate: totalCalls ? Math.round((successfulCalls / totalCalls) * 100) : null,
      },
      byFeature: rows,
      recent: recent.map((r) => ({
        feature: r.meta?.feature || 'unknown',
        provider: r.meta?.provider || null,
        model: r.meta?.model || null,
        latencyMs: r.meta?.latencyMs ?? null,
        success: Boolean(r.meta?.success),
        actorName: r.actorName,
        actorRole: r.actorRole,
        createdAt: r.createdAt,
      })),
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return handleError(error);
  }
}
