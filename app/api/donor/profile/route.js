import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import DonorProfile from '@/models/DonorProfile';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { donorProfileUpdateSchema } from '@/lib/validation';
import { AREA_MAP } from '@/lib/constants';
import { logActivity } from '@/lib/activity';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireUser(['donor']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const [user, profile] = await Promise.all([
      User.findById(auth.user.id).select('name email emailVerified createdAt').lean(),
      DonorProfile.findOne({ user: auth.user.id }).lean(),
    ]);
    if (!user) return fail('Account not found.', 404);

    return ok({
      account: {
        name: user.name,
        email: user.email,
        emailVerified: !!user.emailVerified,
        memberSince: user.createdAt,
      },
      profile: {
        donorType: profile?.donorType || 'Household',
        phone: profile?.phone || '',
        area: profile?.area || '',
        address: profile?.address || '',
        bio: profile?.bio || '',
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req) {
  const auth = await requireUser(['donor']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'donor-profile', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = donorProfileUpdateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    const area = AREA_MAP[data.area];
    const [user, profile] = await Promise.all([
      User.findByIdAndUpdate(auth.user.id, { $set: { name: data.name } }, { new: true, runValidators: true }).select('name email').lean(),
      DonorProfile.findOneAndUpdate(
        { user: auth.user.id },
        {
          $set: {
            donorType: data.donorType,
            phone: data.phone,
            area: data.area,
            address: data.address || '',
            bio: data.bio || '',
            lat: area?.lat ?? null,
            lng: area?.lng ?? null,
          },
        },
        { new: true, upsert: true, runValidators: true }
      ).lean(),
    ]);

    await logActivity({ actor: auth.user, action: 'profile.update', entityType: 'User', entityId: auth.user.id, description: 'Updated donor profile', req });

    return ok({ account: { name: user.name, email: user.email }, profile: { donorType: profile.donorType, phone: profile.phone, area: profile.area, address: profile.address, bio: profile.bio }, message: 'Profile saved.' });
  } catch (error) {
    return handleError(error);
  }
}
