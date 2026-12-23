import { connectDB } from '@/lib/mongodb';
import VolunteerAssignment from '@/models/VolunteerAssignment';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import {
  assignmentCancelSchema,
  assignmentCreateSchema,
  loadAssignmentContexts,
  logAudit,
  resolveVolunteer,
  shapeAssignment,
} from '@/lib/volunteer';

export const dynamic = 'force-dynamic';

// Welfare-side volunteer assignments for the signed-in organization.
// POST { requestId, volunteerId, notes? } assigns an approved volunteer to an
// accepted request owned by this organization. GET lists own assignments.
// PATCH { assignmentId, action: "cancel", reason? } cancels a live assignment
// so the request can be re-assigned.
export async function GET(req) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const query = { organization: auth.user.id };
    if (status && ['assigned', 'accepted', 'on_the_way', 'arrived', 'collected', 'delivered', 'cancelled'].includes(status)) {
      query.status = status;
    }
    const assignments = await VolunteerAssignment.find(query).sort({ createdAt: -1 }).limit(100).lean();
    const contexts = await loadAssignmentContexts(assignments);
    return ok({
      assignments: assignments.map((a) =>
        shapeAssignment(a, {
          ...contexts.get(String(a._id)),
          // The owning organization already holds pickup details for its
          // accepted request; volunteer phone is needed to coordinate.
          revealContacts: a.status !== 'cancelled',
        })
      ),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'welfare-assign-volunteer', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = assignmentCreateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { requestId, volunteerId, notes } = parsed.data;

    await connectDB();

    const org = await WelfareOrganization.findOne({ user: auth.user.id }).lean();
    if (!org) return fail('Organization profile not found. Complete your profile first.', 404);
    if (org.verificationStatus !== 'approved') {
      return fail('Only a verified organization can assign volunteers. Your organization is not approved yet.', 403);
    }

    const request = await DonationRequest.findOne({ _id: requestId, organization: auth.user.id }).lean();
    if (!request) return fail('Request not found.', 404);
    if (request.status !== 'approved') {
      return fail('Only an accepted request can be assigned to a volunteer.', 409);
    }

    const donation = await Donation.findById(request.donation).lean();
    if (!donation) return fail('Donation not found.', 404);
    if (!['accepted', 'ready_for_pickup'].includes(donation.status)) {
      return fail(
        donation.status === 'picked_up' || donation.status === 'completed'
          ? 'This donation was already picked up, so a volunteer pickup is no longer needed.'
          : 'This donation is not in a state that can be assigned for pickup.',
        409
      );
    }

    const resolved = await resolveVolunteer(volunteerId);
    if (!resolved) return fail('Volunteer not found.', 404);
    if (resolved.profile.status !== 'approved' || resolved.user.status !== 'active') {
      return fail('This volunteer is not approved for assignments.', 409);
    }

    const existing = await VolunteerAssignment.findOne({ request: request._id, status: { $ne: 'cancelled' } })
      .select('_id status')
      .lean();
    if (existing) {
      return fail('This request already has a volunteer assigned. Cancel that assignment before re-assigning.', 409);
    }

    let assignment;
    try {
      assignment = await VolunteerAssignment.create({
        request: request._id,
        donation: donation._id,
        donor: donation.donor,
        organization: auth.user.id,
        volunteer: resolved.user._id,
        assignedBy: auth.user.id,
        status: 'assigned',
        notes: notes || '',
        history: [{ status: 'assigned', at: new Date(), by: auth.user.id, byRole: 'welfare', note: notes || '' }],
      });
    } catch (createError) {
      if (createError?.code === 11000) {
        return fail('This request already has a volunteer assigned. Cancel that assignment before re-assigning.', 409);
      }
      throw createError;
    }

    await notify(resolved.user._id, {
      type: NOTIFICATION_TYPES.SYSTEM,
      title: 'New pickup task assigned',
      message: `${org.orgName} assigned you to collect "${donation.title}" from ${donation.pickupArea}. Open your tasks for pickup details.`,
      link: '/volunteer',
    });
    await notify(donation.donor, {
      type: NOTIFICATION_TYPES.SYSTEM,
      title: 'Volunteer assigned for pickup',
      message: `${org.orgName} assigned volunteer ${resolved.user.name} to collect "${donation.title}".`,
      link: '/donor/requests',
    });

    await logAudit({
      actor: auth.user,
      action: 'volunteer.assign',
      entityType: 'VolunteerAssignment',
      entityId: assignment._id,
      description: `Assigned volunteer "${resolved.user.name}" to collect "${donation.title}"`,
      meta: { requestId: String(request._id), donationId: String(donation._id), volunteerId: String(resolved.user._id) },
      req,
    });

    const contexts = await loadAssignmentContexts([assignment.toObject()]);
    return ok(
      {
        assignment: shapeAssignment(assignment.toObject(), {
          ...contexts.get(String(assignment._id)),
          revealContacts: true,
        }),
        message: `${resolved.user.name} was assigned and notified.`,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'welfare-cancel-assignment', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = assignmentCancelSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { assignmentId, reason } = parsed.data;

    await connectDB();
    const assignment = await VolunteerAssignment.findOne({ _id: assignmentId, organization: auth.user.id }).lean();
    if (!assignment) return fail('Assignment not found.', 404);
    if (['delivered', 'cancelled'].includes(assignment.status)) {
      return fail(`A ${assignment.status} assignment cannot be cancelled.`, 409);
    }

    const now = new Date();
    const updated = await VolunteerAssignment.findOneAndUpdate(
      { _id: assignment._id, organization: auth.user.id, status: assignment.status },
      {
        $set: { status: 'cancelled', cancelledAt: now, cancelledBy: auth.user.id, cancelReason: reason || '' },
        $push: { history: { status: 'cancelled', at: now, by: auth.user.id, byRole: 'welfare', note: reason || '' } },
      },
      { new: true }
    ).lean();
    if (!updated) return fail('This assignment changed before it could be cancelled. Refresh and try again.', 409);

    const donation = await Donation.findById(assignment.donation).select('title').lean();
    await notify(assignment.volunteer, {
      type: NOTIFICATION_TYPES.SYSTEM,
      title: 'Pickup task cancelled',
      message: `The pickup task for "${donation?.title || 'a donation'}" was cancelled by the organization.${reason ? ` Reason: ${reason}` : ''}`,
      link: '/volunteer',
    });
    await notify(assignment.donor, {
      type: NOTIFICATION_TYPES.SYSTEM,
      title: 'Volunteer assignment cancelled',
      message: `The volunteer assignment for "${donation?.title || 'your donation'}" was cancelled by the organization.`,
      link: '/donor/requests',
    });

    await logAudit({
      actor: auth.user,
      action: 'volunteer.assignment_cancel',
      entityType: 'VolunteerAssignment',
      entityId: assignment._id,
      description: `Cancelled volunteer assignment for "${donation?.title || 'donation'}"${reason ? ` — ${reason}` : ''}`,
      meta: { volunteerId: String(assignment.volunteer), from: assignment.status, reason },
      req,
    });

    const contexts = await loadAssignmentContexts([updated]);
    return ok({
      assignment: shapeAssignment(updated, { ...contexts.get(String(updated._id)), revealContacts: false }),
      message: 'Assignment cancelled. The volunteer and donor were notified.',
    });
  } catch (error) {
    return handleError(error);
  }
}
