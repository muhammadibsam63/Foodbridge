import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { adminProfileUpdateSchema } from '@/lib/validation';
import { logActivity } from '@/lib/activity';

export const dynamic = 'force-dynamic';

// Self-profile for the signed-in admin only. Email and role are never
// changeable here — only the display name.
export async function GET() {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const user = await User.findById(auth.user.id).select('name email emailVerified createdAt lastLoginAt').lean();
    if (!user) return fail('Account not found.', 404);

    return ok({
      account: {
        name: user.name,
        email: user.email,
        emailVerified: !!user.emailVerified,
        memberSince: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'admin-profile', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = adminProfileUpdateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    await connectDB();
    const user = await User.findByIdAndUpdate(
      auth.user.id,
      { $set: { name: parsed.data.name } },
      { new: true, runValidators: true }
    )
      .select('name email')
      .lean();
    if (!user) return fail('Account not found.', 404);

    await logActivity({
      actor: auth.user,
      action: 'profile.update',
      entityType: 'User',
      entityId: auth.user.id,
      description: 'Updated admin profile',
      req,
    });

    return ok({ account: { name: user.name, email: user.email }, message: 'Profile saved.' });
  } catch (error) {
    return handleError(error);
  }
}
