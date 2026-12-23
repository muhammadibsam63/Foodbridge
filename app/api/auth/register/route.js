import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import DonorProfile from '@/models/DonorProfile';
import WelfareOrganization from '@/models/WelfareOrganization';
import VolunteerProfile from '@/models/VolunteerProfile';
import { hashPassword, hashToken, randomToken, setSessionCookie, publicUser } from '@/lib/auth';
import { donorRegisterSchema, welfareRegisterSchema } from '@/lib/validation';
import { ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { AREA_MAP, NOTIFICATION_TYPES } from '@/lib/constants';
import { sendEmail, verificationEmail, appUrl, devLinksAllowed } from '@/lib/email';
import { notifyAdmins } from '@/lib/notifications';
import { logAudit, volunteerRegisterSchema } from '@/lib/volunteer';

export async function POST(req) {
  const limited = checkRate(req, 'register', { limit: 6, windowMs: 60 * 60 * 1000 });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;

    // Donor, welfare and volunteer accounts can be created here. Admin
    // accounts are never self-service. Volunteers may send either
    // accountType: "volunteer" (existing form convention) or role: "volunteer".
    const requestedType = body.accountType || body.role;
    const accountType = requestedType === 'welfare' ? 'welfare' : requestedType === 'volunteer' ? 'volunteer' : 'donor';
    const schema =
      accountType === 'welfare'
        ? welfareRegisterSchema
        : accountType === 'volunteer'
          ? volunteerRegisterSchema
          : donorRegisterSchema;
    const parsed = schema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    const existing = await User.findOne({ email: data.email }).lean();
    if (existing) {
      return fail('An account with this email already exists.', 409, {
        fields: { email: 'An account with this email already exists. Try signing in instead.' },
      });
    }

    const passwordHash = await hashPassword(data.password);
    const verifyToken = randomToken(24);
    const area = AREA_MAP[data.area];

    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      role: accountType,
      emailVerificationTokenHash: hashToken(verifyToken),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      lastLoginAt: new Date(),
    });

    try {
      if (accountType === 'donor') {
        await DonorProfile.create({
          user: user._id,
          donorType: data.donorType,
          phone: data.phone,
          address: data.address || '',
          area: data.area,
          lat: area?.lat ?? null,
          lng: area?.lng ?? null,
        });
      } else if (accountType === 'volunteer') {
        // Pending until an admin approves via PATCH /api/admin/volunteers.
        await VolunteerProfile.create({
          user: user._id,
          phone: data.phone || '',
          area: data.area || '',
          address: data.address || '',
          vehicleType: data.vehicleType || data.vehicle || '',
          availability: data.availability || '',
          skills: Array.isArray(data.skills)
            ? data.skills
            : String(data.skills || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 12),
          bio: data.bio || '',
          status: 'pending',
        });
      } else {
        await WelfareOrganization.create({
          user: user._id,
          orgName: data.orgName,
          regNumber: data.regNumber,
          contactPerson: data.contactPerson,
          phone: data.phone,
          website: data.website || '',
          description: data.description,
          address: data.address,
          area: data.area,
          lat: area?.lat ?? null,
          lng: area?.lng ?? null,
          capacityPerDay: data.capacityPerDay,
          foodTypes: data.foodTypes,
        });
      }
    } catch (profileError) {
      await User.deleteOne({ _id: user._id });
      throw profileError;
    }

    const verifyUrl = appUrl(`/verify-email?token=${verifyToken}`);
    const emailResult = await sendEmail({ to: data.email, ...verificationEmail(data.name, verifyUrl) });

    if (accountType === 'welfare') {
      await notifyAdmins({
        type: NOTIFICATION_TYPES.ORG_VERIFICATION,
        title: 'New organization needs verification',
        message: `${data.orgName} (${data.area}) registered and is waiting for review.`,
        link: '/admin/verifications',
      });
    }

    if (accountType === 'volunteer') {
      await notifyAdmins({
        type: NOTIFICATION_TYPES.ACCOUNT,
        title: 'New volunteer needs approval',
        message: `${data.name}${data.area ? ` (${data.area})` : ''} registered as a volunteer and is waiting for approval.`,
        link: '/admin/volunteers',
      });
    }

    await logAudit({
      actor: { id: user._id, name: user.name, role: user.role },
      action: 'auth.register',
      entityType: 'User',
      entityId: user._id,
      description: `${accountType === 'welfare' ? 'Welfare organization' : accountType === 'volunteer' ? 'Volunteer' : 'Donor'} account registered`,
      req,
    });

    await setSessionCookie(user);

    return ok(
      {
        user: publicUser(user),
        ...(accountType === 'volunteer'
          ? {
              volunteerProfile: { status: 'pending' },
              message: 'Volunteer account created. An admin must approve your profile before organizations can assign you tasks.',
            }
          : {}),
        requiresVerification: true,
        verifyUrl: !emailResult.delivered && devLinksAllowed() ? verifyUrl : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
