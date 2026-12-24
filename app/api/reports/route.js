import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Report from '@/models/Report';
import Donation from '@/models/Donation';
import User from '@/models/User';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail, parsePagination } from '@/lib/api';
import { reportCreateSchema } from '@/lib/validation';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notifyAdmins } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

// Signed-in user files an abuse/safety report. Reporter is taken from the
// session, never the body (mass-assignment safe via zod whitelist).
export async function POST(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'report-create', { limit: 10, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;
  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = reportCreateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;
    await connectDB();
    if (data.targetId && mongoose.isValidObjectId(data.targetId)) {
      if (data.targetType === 'donation' && !(await Donation.exists({ _id: data.targetId }))) {
        return fail('Reported donation not found.', 404);
      }
      if (['user', 'organization'].includes(data.targetType) && !(await User.exists({ _id: data.targetId }))) {
        return fail('Reported user not found.', 404);
      }
    }
    const report = await Report.create({
      reporter: auth.user.id,
      reporterRole: auth.user.role,
      targetType: data.targetType,
      targetId: data.targetId || '',
      category: data.category,
      description: data.description,
    });
    await notifyAdmins({
      type: NOTIFICATION_TYPES.ADMIN_ALERT,
      title: 'New abuse/safety report',
      message: `${auth.user.name} reported a ${data.targetType} (${data.category.replaceAll('_', ' ')}).`,
      link: '/admin/reports',
    });
    await logActivity({
      actor: auth.user, action: 'report.create', entityType: 'Report', entityId: report._id,
      description: `Filed ${data.category} report against ${data.targetType} ${data.targetId || ''}`.trim(),
      meta: { category: data.category, targetType: data.targetType }, req,
    });
    return ok({ report: serialize(report), message: 'Report submitted. An administrator will review it.' }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

// Own reports only.
export async function GET(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 50 });
    const query = { reporter: auth.user.id };
    const [docs, total] = await Promise.all([
      Report.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Report.countDocuments(query),
    ]);
    return ok({ reports: serialize(docs), pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    return handleError(error);
  }
}
