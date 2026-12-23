import { connectDB } from '@/lib/mongodb';
import VolunteerAssignment from '@/models/VolunteerAssignment';
import VolunteerProfile from '@/models/VolunteerProfile';
import Donation from '@/models/Donation';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import {
  ASSIGNMENT_LABELS,
  ASSIGNMENT_STAGE_FIELD,
  ASSIGNMENT_TRANSITIONS,
  computeRewards,
  loadAssignmentContexts,
  logAudit,
  shapeAssignment,
  taskUpdateSchema,
} from '@/lib/volunteer';

export const dynamic = 'force-dynamic';

const ACTIVE_STATUSES = ['assigned', 'accepted', 'on_the_way', 'arrived', 'collected'];

// The signed-in volunteer's own assignments. Pickup address and donor/org
// contact details are included only while a task is live; cancelled and
// delivered tasks no longer expose them. Rewards are included so the
// dashboard needs one call (see also GET /api/volunteer/rewards).
export async function GET(req) {
  const auth = await requireUser(['volunteer']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    const profile = await VolunteerProfile.findOne({ user: auth.user.id }).lean();
    const query = { volunteer: auth.user.id };
    if (status === 'active') query.status = { $in: ACTIVE_STATUSES };
    else if (status && [...ACTIVE_STATUSES, 'delivered', 'cancelled'].includes(status)) query.status = status;

    const assignments = await VolunteerAssignment.find(query).sort({ createdAt: -1 }).limit(100).lean();
    const contexts = await loadAssignmentContexts(assignments);
    const rewards = await computeRewards(auth.user.id);

    return ok({
      profileStatus: profile?.status || 'pending',
      tasks: assignments.map((a) =>
        shapeAssignment(a, {
          ...contexts.get(String(a._id)),
          revealContacts: ACTIVE_STATUSES.includes(a.status),
        })
      ),
      rewards,
    });
  } catch (error) {
    return handleError(error);
  }
}

// PATCH { assignmentId, status, note? } — transitions are validated on the
// server (assigned -> accepted -> on_the_way -> arrived -> collected ->
// delivered; cancelled only as a decline before setting out). Every change
// is timestamped in history and notifies the organization and the donor.
// Marking collected/delivered does not replace the organization's pickup
// verification or distribution recording.
export async function PATCH(req) {
  const auth = await requireUser(['volunteer']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'volunteer-task-update', { limit: 120, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = taskUpdateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const assignmentId = parsed.data.assignmentId || parsed.data.id;
    if (!assignmentId) return fail('Choose a task.', 422, { fields: { assignmentId: 'Choose a task.' } });
    const { status: nextStatus, note } = parsed.data;

    await connectDB();
    const profile = await VolunteerProfile.findOne({ user: auth.user.id }).select('status').lean();
    if (!profile || profile.status !== 'approved') {
      return fail('Your volunteer profile is not approved, so you cannot update tasks yet.', 403);
    }

    const assignment = await VolunteerAssignment.findOne({ _id: assignmentId, volunteer: auth.user.id }).lean();
    if (!assignment) return fail('Task not found.', 404);

    const allowed = ASSIGNMENT_TRANSITIONS[assignment.status] || [];
    if (!allowed.includes(nextStatus)) {
      return fail(
        assignment.status === nextStatus
          ? `This task is already marked "${ASSIGNMENT_LABELS[nextStatus]}".`
          : `This task cannot move from "${ASSIGNMENT_LABELS[assignment.status]}" to "${ASSIGNMENT_LABELS[nextStatus]}".`,
        409
      );
    }

    if (nextStatus === 'collected' || nextStatus === 'delivered') {
      const gateDonation = await Donation.findById(assignment.donation).select('status').lean();
      if (nextStatus === 'collected' && !['ready_for_pickup','picked_up','completed'].includes(gateDonation?.status)) {
        return fail('The donor has not marked this food ready yet, so it cannot be collected.', 409);
      }
      if (nextStatus === 'delivered' && !['picked_up','completed'].includes(gateDonation?.status)) {
        return fail('Pickup verification is still pending. The organization must verify the pickup code before delivery can be confirmed.', 409);
      }
    }
    const now = new Date();
    const set = { status: nextStatus };
    const stageField = ASSIGNMENT_STAGE_FIELD[nextStatus];
    if (stageField) set[stageField] = now;
    if (nextStatus === 'cancelled') {
      set.cancelledBy = auth.user.id;
      set.cancelReason = note || 'Declined by volunteer.';
    }

    const updated = await VolunteerAssignment.findOneAndUpdate(
      { _id: assignment._id, volunteer: auth.user.id, status: assignment.status },
      {
        $set: set,
        $push: { history: { status: nextStatus, at: now, by: auth.user.id, byRole: 'volunteer', note: note || '' } },
      },
      { new: true }
    ).lean();
    if (!updated) return fail('This task changed before the update could be saved. Refresh and try again.', 409);

    const donation = await Donation.findById(assignment.donation).select('title').lean();
    const title = donation?.title || 'the donation';
    const notification = {
      type: NOTIFICATION_TYPES.SYSTEM,
      title: ASSIGNMENT_LABELS[nextStatus],
      message:
        nextStatus === 'cancelled'
          ? `Volunteer ${auth.user.name} declined the pickup task for "${title}".${note ? ` Note: ${note}` : ''}`
          : `Volunteer ${auth.user.name}: ${ASSIGNMENT_LABELS[nextStatus].toLowerCase()} — "${title}".${note ? ` Note: ${note}` : ''}`,
    };
    await notify(assignment.organization, { ...notification, link: '/welfare/accepted' });
    await notify(assignment.donor, { ...notification, link: '/donor/requests' });

    await logAudit({
      actor: auth.user,
      action: `volunteer.task_${nextStatus}`,
      entityType: 'VolunteerAssignment',
      entityId: assignment._id,
      description: `Marked "${title}" task as ${nextStatus}`,
      meta: { from: assignment.status, to: nextStatus, donationId: String(assignment.donation), note },
      req,
    });

    const contexts = await loadAssignmentContexts([updated]);
    return ok({
      task: shapeAssignment(updated, {
        ...contexts.get(String(updated._id)),
        revealContacts: ACTIVE_STATUSES.includes(updated.status),
      }),
      rewards: await computeRewards(auth.user.id),
      message: `Task updated: ${ASSIGNMENT_LABELS[nextStatus]}. The organization and donor were notified.`,
    });
  } catch (error) {
    return handleError(error);
  }
}
