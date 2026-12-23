import { connectDB } from '@/lib/mongodb';
import VolunteerProfile from '@/models/VolunteerProfile';
import VolunteerAssignment from '@/models/VolunteerAssignment';
import User from '@/models/User';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail, escapeRegex, parsePagination } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { adminVolunteerActionSchema, logAudit, resolveVolunteer, shapeVolunteer } from '@/lib/volunteer';

export const dynamic = 'force-dynamic';

// Admin volunteer management. GET lists profiles (filter ?status=&q=);
// PATCH { id, action: approve|reject|suspend, note? } reviews one volunteer.
// `id` may be the profile id or the user id.
export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 50 });
    const status = searchParams.get('status');
    const q = (searchParams.get('q') || '').trim().slice(0, 80);

    const query = {};
    if (status && ['pending', 'approved', 'rejected', 'suspended'].includes(status)) query.status = status;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      const matchingUsers = await User.find({ role: 'volunteer', $or: [{ name: rx }, { email: rx }] })
        .select('_id')
        .lean();
      query.$or = [{ area: rx }, { user: { $in: matchingUsers.map((u) => u._id) } }];
    }

    const [profiles, total, pendingCount] = await Promise.all([
      VolunteerProfile.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      VolunteerProfile.countDocuments(query),
      VolunteerProfile.countDocuments({ status: 'pending' }),
    ]);

    const userIds = profiles.map((p) => p.user);
    const [users, deliveredRows, activeRows] = await Promise.all([
      User.find({ _id: { $in: userIds } }).select('name email status createdAt').lean(),
      VolunteerAssignment.aggregate([
        { $match: { volunteer: { $in: userIds }, status: 'delivered' } },
        { $group: { _id: '$volunteer', count: { $sum: 1 } } },
      ]),
      VolunteerAssignment.aggregate([
        { $match: { volunteer: { $in: userIds }, status: { $nin: ['delivered', 'cancelled'] } } },
        { $group: { _id: '$volunteer', count: { $sum: 1 } } },
      ]),
    ]);
    const userMap = new Map(users.map((u) => [String(u._id), u]));
    const deliveredMap = new Map(deliveredRows.map((r) => [String(r._id), r.count]));
    const activeMap = new Map(activeRows.map((r) => [String(r._id), r.count]));

    return ok({
      volunteers: profiles.map((p) =>
        shapeVolunteer(p, userMap.get(String(p.user)), { completedTasks: deliveredMap.get(String(p.user)) || 0, activeTasks: activeMap.get(String(p.user)) || 0 })
      ),
      pendingCount,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'admin-volunteer-review', { limit: 80, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = adminVolunteerActionSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { id, action, note } = parsed.data;

    await connectDB();
    const resolved = await resolveVolunteer(id);
    if (!resolved) return fail('Volunteer not found.', 404);
    const { profile, user } = resolved;

    const nextStatus = { approve: 'approved', reject: 'rejected', suspend: 'suspended' }[action];
    if (profile.status === nextStatus) {
      return fail(`This volunteer is already ${nextStatus}.`, 409);
    }
    if (action === 'reject' && profile.status === 'suspended') {
      return fail('A suspended volunteer must be approved again or stay suspended; rejection is for pending applications.', 409);
    }

    const now = new Date();
    const updated = await VolunteerProfile.findOneAndUpdate(
      { _id: profile._id, status: profile.status },
      { $set: { status: nextStatus, reviewNote: note || '', reviewedBy: auth.user.id, reviewedAt: now } },
      { new: true }
    ).lean();
    if (!updated) return fail('This volunteer changed before the review could be saved. Refresh and try again.', 409);

    // Suspending also suspends the login; approving reactivates it. Rejecting
    // keeps the login active so the volunteer can see the decision.
    if (action === 'suspend') {
      await User.updateOne(
        { _id: user._id },
        { $set: { status: 'suspended', suspendedReason: note || 'Volunteer profile suspended by admin.', suspendedAt: now } }
      );
    } else if (action === 'approve' && user.status !== 'active') {
      await User.updateOne({ _id: user._id }, { $set: { status: 'active', suspendedReason: '', suspendedAt: null } });
    }

    const messages = {
      approve: {
        title: 'Volunteer profile approved',
        message: `Your volunteer profile is approved. Welfare organizations can now assign you pickup tasks.${note ? ` Admin note: ${note}` : ''}`,
      },
      reject: {
        title: 'Volunteer profile not approved',
        message: `Your volunteer application was not approved.${note ? ` Reason: ${note}` : ''}`,
      },
      suspend: {
        title: 'Volunteer profile suspended',
        message: `Your volunteer profile has been suspended.${note ? ` Reason: ${note}` : ''} Contact FoodBridge support if you think this is a mistake.`,
      },
    };
    await notify(user._id, { type: NOTIFICATION_TYPES.ACCOUNT, ...messages[action], link: '/volunteer' });

    await logAudit({
      actor: auth.user,
      action: `volunteer.${action}`,
      entityType: 'VolunteerProfile',
      entityId: profile._id,
      description: `${action === 'approve' ? 'Approved' : action === 'reject' ? 'Rejected' : 'Suspended'} volunteer "${user.name}"${note ? ` — ${note}` : ''}`,
      meta: { volunteerId: String(user._id), from: profile.status, to: nextStatus, note },
      req,
    });

    const freshUser = await User.findById(user._id).select('name email status createdAt').lean();
    return ok({
      volunteer: shapeVolunteer(updated, freshUser),
      message:
        action === 'approve'
          ? `${user.name} is now an approved volunteer.`
          : action === 'reject'
            ? `${user.name} was rejected and notified.`
            : `${user.name} was suspended and notified.`,
    });
  } catch (error) {
    return handleError(error);
  }
}
