import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import PasswordResetToken from '@/models/PasswordResetToken';
import { hashPassword, hashToken, clearSessionCookie } from '@/lib/auth';
import { resetPasswordSchema } from '@/lib/validation';
import { ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';

export async function POST(req) {
  const limited = checkRate(req, 'reset-password', { limit: 10, windowMs: 15 * 60 * 1000 });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    await connectDB();
    const record = await PasswordResetToken.findOne({
      tokenHash: hashToken(parsed.data.token),
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });
    if (!record) return fail('This reset link is invalid or has expired. Request a new link.', 400);

    const user = await User.findById(record.user);
    if (!user || user.status !== 'active') return fail('This account is not available. Contact support.', 400);

    user.passwordHash = await hashPassword(parsed.data.password);
    user.passwordChangedAt = new Date();
    await user.save();

    // Single use: mark this token used and remove all other tokens for the user.
    await PasswordResetToken.updateOne({ _id: record._id }, { $set: { usedAt: new Date() } });
    await PasswordResetToken.deleteMany({ user: user._id, _id: { $ne: record._id } });

    await clearSessionCookie();
    await notify(user._id, {
      type: NOTIFICATION_TYPES.ACCOUNT,
      title: 'Password changed',
      message: 'Your FoodBridge password was reset. All other sessions were signed out.',
      link: user.role === 'welfare' ? '/welfare/profile' : user.role === 'admin' ? '/admin/settings' : '/donor/profile',
    });
    await logActivity({ actor: user, action: 'auth.password_reset', entityType: 'User', entityId: user._id, description: 'Password reset with email link', req });

    return ok({ success: true, message: 'Password updated. You can sign in with your new password.' });
  } catch (error) {
    return handleError(error);
  }
}
