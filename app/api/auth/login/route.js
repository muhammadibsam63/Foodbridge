import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { verifyPassword, setSessionCookie, publicUser } from '@/lib/auth';
import { loginSchema } from '@/lib/validation';
import { ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { ROLE_HOME } from '@/lib/constants';
import { logActivity } from '@/lib/activity';

export async function POST(req) {
  const limited = checkRate(req, 'login', { limit: 15, windowMs: 10 * 60 * 1000 });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { email, password } = parsed.data;

    const emailLimited = checkRate(req, 'login-email', { limit: 8, windowMs: 10 * 60 * 1000, key: email });
    if (emailLimited) return emailLimited;

    await connectDB();
    const generic = 'Incorrect email or password.';
    let user = await User.findOne({ email }).select('+passwordHash');
    // A simple username can be used instead of the full email address
    // (for example "ayesha" for "ayesha@example.com").
    if (!user && !email.includes('@')) {
      const pattern = new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}@`);
      const matches = await User.find({ email: pattern }).select('+passwordHash').limit(2);
      if (matches.length === 1) user = matches[0];
    }

    if (!user) {
      // Dummy compare so missing accounts take the same time as wrong passwords.
      await verifyPassword(password, '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva');
      return fail(generic, 401);
    }
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await logActivity({
        actor: { id: user._id, name: user.name, role: user.role },
        action: 'auth.login_failed',
        entityType: 'User',
        entityId: user._id,
        description: 'Failed sign-in attempt',
        req,
      });
      return fail(generic, 401);
    }

    if (user.status === 'suspended') {
      return fail(
        `This account is suspended.${user.suspendedReason ? ` Reason: ${user.suspendedReason}` : ''} Contact FoodBridge support if you think this is a mistake.`,
        403
      );
    }
    user.lastLoginAt = new Date();
    await user.save();

    await setSessionCookie(user);
    await logActivity({
      actor: user,
      action: 'auth.login',
      entityType: 'User',
      entityId: user._id,
      description: 'Signed in',
      req,
    });

    return ok({ user: publicUser(user), redirectTo: ROLE_HOME[user.role] || '/' });
  } catch (error) {
    return handleError(error);
  }
}
