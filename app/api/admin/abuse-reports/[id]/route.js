import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Report from '@/models/Report';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { reportResolveSchema } from '@/lib/validation';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export async function PATCH(req, { params }) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'admin-report-resolve', { limit: 120, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Report not found.', 404);
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = reportResolveSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    await connectDB();
    const closed = ['resolved', 'dismissed'].includes(parsed.data.status);
    const report = await Report.findOneAndUpdate(
      { _id: id, status: { $nin: ['resolved', 'dismissed'] } },
      {
        $set: {
          status: parsed.data.status,
          resolutionNote: parsed.data.resolutionNote || '',
          resolvedBy: closed ? auth.user.id : null,
          resolvedAt: closed ? new Date() : null,
        },
      },
      { new: true }
    );
    if (!report) return fail('Report not found or already closed.', 409);
    if (closed) {
      await notify(report.reporter, {
        type: NOTIFICATION_TYPES.REPORT_UPDATE,
        title: 'Your report was reviewed',
        message: `Your ${report.category.replaceAll('_', ' ')} report was ${report.status}.${report.resolutionNote ? ` Note: ${report.resolutionNote}` : ''}`,
        link: '/notifications',
      });
    }
    await logActivity({
      actor: auth.user, action: `report.${report.status}`, entityType: 'Report', entityId: report._id,
      description: `Admin marked report ${report.status}${report.resolutionNote ? `: ${report.resolutionNote}` : ''}`,
      meta: { category: report.category, targetType: report.targetType, targetId: report.targetId }, req,
    });
    return ok({ report: serialize(report), message: `Report marked ${report.status}.` });
  } catch (error) {
    return handleError(error);
  }
}
