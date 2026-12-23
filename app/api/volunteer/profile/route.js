import { connectDB } from '@/lib/mongodb';
import VolunteerProfile from '@/models/VolunteerProfile';
import User from '@/models/User';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { computeRewards, logAudit, shapeVolunteer, volunteerProfileUpdateSchema } from '@/lib/volunteer';

export const dynamic = 'force-dynamic';

// Own volunteer profile. PATCH updates contact/vehicle details only; the
// approval status can never be changed here (admin-only).
export async function GET() {
  const auth = await requireUser(['volunteer']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const profile = await VolunteerProfile.findOne({ user: auth.user.id }).lean();
    if (!profile) return fail('Volunteer profile not found.', 404);
    const user = await User.findById(auth.user.id).select('name email status createdAt').lean();
    return ok({
      profile: shapeVolunteer(profile, user),
      rewards: await computeRewards(auth.user.id),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req) {
  const auth = await requireUser(['volunteer']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'volunteer-profile-update', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = volunteerProfileUpdateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    const profile = await VolunteerProfile.findOne({ user: auth.user.id });
    if (!profile) return fail('Volunteer profile not found.', 404);

    if (data.name && data.name !== auth.user.name) {
      await User.updateOne({ _id: auth.user.id }, { $set: { name: data.name } });
    }
    profile.phone = data.phone || '';
    profile.area = data.area || '';
    profile.address = data.address || '';
    profile.vehicleType = data.vehicleType || data.vehicle || '';
    profile.availability = data.availability || '';
    profile.bio = data.bio || '';
    await profile.save();

    await logAudit({
      actor: auth.user,
      action: 'volunteer.profile_update',
      entityType: 'VolunteerProfile',
      entityId: profile._id,
      description: 'Updated volunteer profile',
      req,
    });

    const user = await User.findById(auth.user.id).select('name email status createdAt').lean();
    return ok({
      profile: shapeVolunteer(profile.toObject(), user),
      message: 'Profile updated.',
    });
  } catch (error) {
    return handleError(error);
  }
}
