import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';

const schema = z
  .object({
    action: z.enum(['suspend', 'activate']),
    reason: z.string().trim().max(300).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'suspend' && data.reason.length < 5) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['reason'], message: 'Give a short reason for suspending this account (at least 5 characters).' });
    }
  });

export async function POST(req, { params }) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'admin-suspend', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Account not found.', 404);

    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = schema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { action, reason } = parsed.data;

    await connectDB();
    const target = await User.findById(id).lean();
    if (!target) return fail('Account not found.', 404);
    if (target.role === 'admin') return fail('Administrator accounts cannot be suspended from this screen.', 403);
    if (String(target._id) === auth.user.id) return fail('You cannot change the status of your own account.', 400);

    const now = new Date();
    const update =
      action === 'suspend'
        ? { $set: { status: 'suspended', suspendedReason: reason, suspendedAt: now } }
        : { $set: { status: 'active', suspendedReason: '', suspendedAt: null } };

    const updated = await User.findByIdAndUpdate(id, update, { new: true }).lean();

    if (action === 'suspend') {
      await notify(target._id, {
        type: NOTIFICATION_TYPES.ACCOUNT,
        title: 'Account suspended',
        message: `Your account was suspended by a FoodBridge administrator. Reason: ${reason}`,
        link: '/contact',
      });
    } else {
      await notify(target._id, {
        type: NOTIFICATION_TYPES.ACCOUNT,
        title: 'Account reactivated',
        message: 'Your FoodBridge account is active again. You can sign in and continue.',
        link: target.role === 'welfare' ? '/welfare' : '/donor',
      });
    }

    await logActivity({
      actor: auth.user,
      action: action === 'suspend' ? 'user.suspend' : 'user.activate',
      entityType: 'User',
      entityId: target._id,
      description: `${action === 'suspend' ? 'Suspended' : 'Reactivated'} ${target.role} account ${target.email}${reason ? ` — reason: ${reason}` : ''}`,
      meta: { targetEmail: target.email, targetRole: target.role, reason },
      req,
    });

    return ok({
      user: { _id: String(updated._id), status: updated.status, suspendedReason: updated.suspendedReason },
      message: action === 'suspend' ? 'Account suspended. The user has been notified.' : 'Account reactivated. The user has been notified.',
    });
  } catch (error) {
    return handleError(error);
  }
}
