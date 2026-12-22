import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/mongodb';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';
import { serialize } from '@/lib/serialize';

const schema = z
  .object({
    action: z.enum(['approve', 'reject']),
    note: z.string().trim().max(500).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'reject' && data.note.length < 5) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['note'], message: 'Explain why the application was rejected (at least 5 characters).' });
    }
  });

export async function POST(req, { params }) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'admin-review', { limit: 80, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Organization not found.', 404);

    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = schema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { action, note } = parsed.data;

    await connectDB();
    const org = await WelfareOrganization.findById(id).lean();
    if (!org) return fail('Organization not found.', 404);
    if (org.verificationStatus !== 'pending') {
      return fail(`This organization was already reviewed (current status: ${org.verificationStatus}).`, 409);
    }

    const now = new Date();
    const nextStatus = action === 'approve' ? 'approved' : 'rejected';
    const updated = await WelfareOrganization.findOneAndUpdate(
      { _id: id, verificationStatus: 'pending' },
      {
        $set: {
          verificationStatus: nextStatus,
          verificationNote: note || '',
          reviewedBy: auth.user.id,
          reviewedAt: now,
        },
      },
      { new: true }
    ).lean();
    if (!updated) return fail('This organization was already reviewed by another admin.', 409);

    if (action === 'approve') {
      await notify(org.user, {
        type: NOTIFICATION_TYPES.ORG_VERIFICATION,
        title: 'Organization verified',
        message: `${org.orgName} is now a verified organization on FoodBridge. You can browse and request available food.${note ? ` Admin note: ${note}` : ''}`,
        link: '/welfare',
      });
    } else {
      await notify(org.user, {
        type: NOTIFICATION_TYPES.ORG_VERIFICATION,
        title: 'Verification not approved',
        message: `Your verification was not approved. Reason: ${note} Update your organization profile and resubmit it for review.`,
        link: '/welfare/profile',
      });
    }

    await logActivity({
      actor: auth.user,
      action: action === 'approve' ? 'org.approve' : 'org.reject',
      entityType: 'WelfareOrganization',
      entityId: org._id,
      description: `${action === 'approve' ? 'Approved' : 'Rejected'} organization "${org.orgName}"${note ? ` — ${note}` : ''}`,
      meta: { orgName: org.orgName, note },
      req,
    });

    return ok({
      organization: serialize({ _id: updated._id, verificationStatus: updated.verificationStatus, verificationNote: updated.verificationNote }),
      message: action === 'approve' ? `${org.orgName} is now verified.` : `${org.orgName} was rejected and notified.`,
    });
  } catch (error) {
    return handleError(error);
  }
}
