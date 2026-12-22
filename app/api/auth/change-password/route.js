import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { hashPassword, verifyPassword, setSessionCookie } from '@/lib/auth';
import { changePasswordSchema } from '@/lib/validation';
import { ok, fail, readJson, handleError, checkRate, zodFail, requireUser } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';

export async function POST(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'change-password', { limit: 8, windowMs: 15 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    await connectDB();
    const user = await User.findById(auth.user.id).select('+passwordHash');
    if (!user) return fail('Account not found.', 404);

    const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
    if (!valid) return fail('Your current password is not correct.', 400, { fields: { currentPassword: 'Your current password is not correct.' } });

    if (await verifyPassword(parsed.data.newPassword, user.passwordHash)) {
      return fail('Choose a new password that is different from your current one.', 400, {
        fields: { newPassword: 'Choose a password that is different from your current one.' },
      });
    }

    user.passwordHash = await hashPassword(parsed.data.newPassword);
    user.passwordChangedAt = new Date();
    await user.save();

    // Re-issue the session so this device stays signed in while all older sessions become invalid.
    await setSessionCookie(user);

    const link = user.role === 'donor' ? '/donor/profile' : user.role === 'welfare' ? '/welfare/profile' : '/admin/settings';
    await notify(user._id, {
      type: NOTIFICATION_TYPES.ACCOUNT,
      title: 'Password changed',
      message: 'Your password was changed and older sessions on other devices were signed out.',
      link,
    });
    await logActivity({ actor: auth.user, action: 'auth.password_change', entityType: 'User', entityId: user._id, description: 'Password changed from profile settings', req });

    return ok({ success: true, message: 'Password updated.' });
  } catch (error) {
    return handleError(error);
  }
}
