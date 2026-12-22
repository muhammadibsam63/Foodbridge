import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { hashToken } from '@/lib/auth';
import { verifyEmailSchema } from '@/lib/validation';
import { ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';

export async function POST(req) {
  const limited = checkRate(req, 'verify-email', { limit: 20, windowMs: 15 * 60 * 1000 });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = verifyEmailSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    await connectDB();
    const tokenHash = hashToken(parsed.data.token);
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationTokenHash +emailVerificationExpires');

    if (!user) {
      return fail('This verification link is invalid or has expired. Request a new link from your account.', 400);
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    await notify(user._id, {
      type: NOTIFICATION_TYPES.ACCOUNT,
      title: 'Email verified',
      message: 'Your email address is verified. Thank you for helping rescue food in Karachi.',
      link: user.role === 'welfare' ? '/welfare/profile' : '/donor/profile',
    });
    await logActivity({ actor: user, action: 'auth.email_verified', entityType: 'User', entityId: user._id, description: 'Email verified', req });

    return ok({ success: true, message: 'Your email is verified.' });
  } catch (error) {
    return handleError(error);
  }
}
