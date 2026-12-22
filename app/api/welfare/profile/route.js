import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { welfareProfileUpdateSchema } from '@/lib/validation';
import { AREA_MAP } from '@/lib/constants';
import { logActivity } from '@/lib/activity';
import { notifyAdmins } from '@/lib/notifications';
import { fullOrganization } from '@/lib/shapes';

export const dynamic = 'force-dynamic';

function cleanDocuments(documents = []) {
  return documents
    .filter((d) => d && typeof d.url === 'string' && (/^https:\/\//.test(d.url) || /^http:\/\//.test(d.url) || /^\/uploads\//.test(d.url)))
    .slice(0, 10)
    .map((d) => ({ name: String(d.name || 'Document').slice(0, 120), url: d.url.slice(0, 500) }));
}

export async function GET() {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const org = await WelfareOrganization.findOne({ user: auth.user.id }).populate('user', 'name email status emailVerified createdAt').lean();
    if (!org) return fail('Organization profile not found.', 404);
    return ok({
      organization: fullOrganization(org),
      account: {
        name: org.user?.name || '',
        email: org.user?.email || '',
        emailVerified: !!org.user?.emailVerified,
        status: org.user?.status || 'active',
        memberSince: org.user?.createdAt || null,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'welfare-profile', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = welfareProfileUpdateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    const existing = await WelfareOrganization.findOne({ user: auth.user.id });
    if (!existing) return fail('Organization profile not found.', 404);

    const area = AREA_MAP[data.area];
    const resubmitting = existing.verificationStatus === 'rejected';

    await User.updateOne({ _id: auth.user.id }, { $set: { name: data.name } }, { runValidators: true });

    const $set = {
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
      vehicleType: data.vehicleType || '',
      documents: cleanDocuments(data.documents),
    };
    if (resubmitting) {
      $set.verificationStatus = 'pending';
      $set.verificationNote = '';
      $set.submittedAt = new Date();
      $set.reviewedAt = null;
      $set.reviewedBy = null;
    }

    const updated = await WelfareOrganization.findOneAndUpdate({ user: auth.user.id }, { $set }, { new: true, runValidators: true })
      .populate('user', 'name email status emailVerified createdAt')
      .lean();

    if (resubmitting) {
      await notifyAdmins({
        type: 'org_verification',
        title: 'Organization resubmitted for verification',
        message: `${updated.orgName} (${updated.area}) updated its profile and is waiting for review again.`,
        link: '/admin/verifications',
      });
    }

    await logActivity({
      actor: auth.user,
      action: resubmitting ? 'org.resubmit' : 'org.profile_update',
      entityType: 'WelfareOrganization',
      entityId: updated._id,
      description: resubmitting ? 'Resubmitted organization profile for verification' : 'Updated organization profile',
      req,
    });

    return ok({
      organization: fullOrganization(updated),
      message: resubmitting ? 'Profile saved and sent to admins for verification again.' : 'Organization profile saved.',
    });
  } catch (error) {
    return handleError(error);
  }
}
