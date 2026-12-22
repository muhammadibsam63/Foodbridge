import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { hashToken, randomToken } from '@/lib/auth';
import { resendVerificationSchema } from '@/lib/validation';
import { ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { sendEmail, verificationEmail, appUrl, devLinksAllowed } from '@/lib/email';

export async function POST(req) {
  const limited = checkRate(req, 'resend-verification', { limit: 5, windowMs: 30 * 60 * 1000 });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = resendVerificationSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    await connectDB();
    const user = await User.findOne({ email: parsed.data.email });
    const generic = { message: 'If that account exists and is not verified, a new verification link is on its way.' };

    if (!user || user.emailVerified || user.status !== 'active') return ok(generic);

    const verifyToken = randomToken(24);
    user.emailVerificationTokenHash = hashToken(verifyToken);
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const verifyUrl = appUrl(`/verify-email?token=${verifyToken}`);
    const result = await sendEmail({ to: user.email, ...verificationEmail(user.name, verifyUrl) });
    return ok({ ...generic, verifyUrl: !result.delivered && devLinksAllowed() ? verifyUrl : undefined });
  } catch (error) {
    return handleError(error);
  }
}
