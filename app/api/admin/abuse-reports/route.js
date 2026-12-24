import { connectDB } from '@/lib/mongodb';
import Report from '@/models/Report';
import User from '@/models/User';
import { requireUser, ok, fail, handleError, parsePagination } from '@/lib/api';
import { REPORT_CATEGORIES, REPORT_STATUSES } from '@/lib/constants';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

// Admin abuse-report queue (distinct from /api/admin/reports CSV exports).
export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 100 });
    const status = searchParams.get('status') || '';
    const category = searchParams.get('category') || '';
    if (status && !REPORT_STATUSES.includes(status)) return fail('Unknown report status.', 422);
    if (category && !REPORT_CATEGORIES.includes(category)) return fail('Unknown report category.', 422);
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    const [docs, total, byStatus] = await Promise.all([
      Report.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Report.countDocuments(query),
      Report.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    const reporters = await User.find({ _id: { $in: docs.map((d) => d.reporter) } }).select('name email role').lean();
    const map = new Map(reporters.map((u) => [String(u._id), u]));
    return ok({
      reports: docs.map((d) => serialize({ ...d, reporterInfo: map.get(String(d.reporter)) || null })),
      counts: Object.fromEntries(byStatus.map((r) => [r._id, r.count])),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return handleError(error);
  }
}
