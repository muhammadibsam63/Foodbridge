import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import DonorProfile from '@/models/DonorProfile';
import WelfareOrganization from '@/models/WelfareOrganization';
import { hashPassword, hashToken, randomToken, setSessionCookie, publicUser } from '@/lib/auth';
import { donorRegisterSchema, welfareRegisterSchema } from '@/lib/validation';
import { ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { AREA_MAP, NOTIFICATION_TYPES } from '@/lib/constants';
import { sendEmail, verificationEmail, appUrl, devLinksAllowed } from '@/lib/email';
import { notifyAdmins } from '@/lib/notifications';
import { logActivity } from '@/lib/activity';

export async function POST(req) {
  const limited = checkRate(req, 'register', { limit: 6, windowMs: 60 * 60 * 1000 });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;

    // Only donor and welfare accounts can be created here. Admin accounts are never self-service.
    const accountType = body.accountType === 'welfare' ? 'welfare' : 'donor';
    const schema = accountType === 'welfare' ? welfareRegisterSchema : donorRegisterSchema;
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

    await logActivity({
      actor: { id: user._id, name: user.name, role: user.role },
      action: 'auth.register',
      entityType: 'User',
      entityId: user._id,
      description: `${accountType === 'welfare' ? 'Welfare organization' : 'Donor'} account registered`,
      req,
    });

    await setSessionCookie(user);

    return ok(
      {
        user: publicUser(user),
        requiresVerification: true,
        verifyUrl: !emailResult.delivered && devLinksAllowed() ? verifyUrl : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
