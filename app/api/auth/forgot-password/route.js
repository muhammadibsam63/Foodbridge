import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import PasswordResetToken from '@/models/PasswordResetToken';
import { hashToken, randomToken } from '@/lib/auth';
import { forgotPasswordSchema } from '@/lib/validation';
import { ok, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { sendEmail, resetEmail, appUrl, devLinksAllowed } from '@/lib/email';

export async function POST(req) {
  const limited = checkRate(req, 'forgot-password', { limit: 5, windowMs: 15 * 60 * 1000 });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    await connectDB();
    const user = await User.findOne({ email: parsed.data.email, status: 'active' });
    const generic = { message: 'If an account exists for that email, a password reset link has been sent. The link expires in 30 minutes.' };

    if (!user) return ok(generic);

    const token = randomToken(32);
    await PasswordResetToken.deleteMany({ user: user._id });
    await PasswordResetToken.create({
      user: user._id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    const resetUrl = appUrl(`/reset-password?token=${token}`);
    const result = await sendEmail({ to: user.email, ...resetEmail(user.name, resetUrl) });
    return ok({ ...generic, resetUrl: !result.delivered && devLinksAllowed() ? resetUrl : undefined });
  } catch (error) {
    return handleError(error);
  }
}
