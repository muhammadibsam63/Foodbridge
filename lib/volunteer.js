import mongoose from 'mongoose';
import { z } from 'zod';
import VolunteerProfile from '../models/VolunteerProfile.js';
import VolunteerAssignment from '../models/VolunteerAssignment.js';
import Distribution, { DISTRIBUTION_METHODS } from '../models/Distribution.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import DonorProfile from '../models/DonorProfile.js';
import WelfareOrganization from '../models/WelfareOrganization.js';
import { AREA_NAMES, VEHICLE_TYPES } from './constants.js';
import { emailSchema, passwordSchema, phoneSchema } from './validation.js';
import { logActivity } from './activity.js';
import { getClientIp } from './rateLimit.js';

// Shared server helpers for the volunteer / distribution / review backend.
// Roles and ownership are always checked in the route handlers; nothing here
// trusts values sent by the browser.

export const ASSIGNMENT_TRANSITIONS = {
  assigned: ['accepted', 'cancelled'],
  accepted: ['on_the_way', 'cancelled'],
  on_the_way: ['arrived'],
  arrived: ['collected'],
  collected: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const ASSIGNMENT_STAGE_FIELD = {
  accepted: 'acceptedAt',
  on_the_way: 'onTheWayAt',
  arrived: 'arrivedAt',
  collected: 'collectedAt',
  delivered: 'deliveredAt',
  cancelled: 'cancelledAt',
};

export const ASSIGNMENT_LABELS = {
  assigned: 'Assigned',
  accepted: 'Accepted by volunteer',
  on_the_way: 'Volunteer is on the way',
  arrived: 'Volunteer arrived at pickup',
  collected: 'Food collected by volunteer',
  delivered: 'Delivered to the organization',
  cancelled: 'Assignment cancelled',
};

/* ------------------------------ Validation ------------------------------ */

const objectId = (message) =>
  z
    .string()
    .trim()
    .refine((v) => mongoose.isValidObjectId(v), { message });

const optionalPhone = z
  .union([phoneSchema, z.literal('')])
  .optional()
  .default('');

const optionalArea = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine((v) => v === '' || AREA_NAMES.includes(v), { message: 'Choose your area in Karachi.' });

const vehicleField = z
  .union([z.enum(VEHICLE_TYPES), z.enum(['None', ''])])
  .optional()
  .default('');

// Volunteer registration. Name/email/password are required; profile details
// are optional-but-validated so the form can stay short — an admin reviews
// the profile before the volunteer can be assigned anything.
export const volunteerRegisterSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(80, 'Name is too long.'),
  email: emailSchema,
  password: passwordSchema,
  phone: optionalPhone,
  area: optionalArea,
  address: z.string().trim().max(240, 'Address is too long.').optional().default(''),
  vehicleType: vehicleField,
  vehicle: vehicleField,
  availability: z.string().trim().max(200).optional().default(''),
  skills: z
    .union([z.array(z.string().trim().min(1).max(60)).max(12), z.string().trim().max(300)])
    .optional()
    .default([]),
  bio: z.string().trim().max(500, 'Bio is too long.').optional().default(''),
  agree: z
    .literal(true, { errorMap: () => ({ message: 'You must accept the food safety and platform rules.' }) })
    .optional(),
});

export const volunteerProfileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(80).optional(),
  phone: optionalPhone,
  area: optionalArea,
  address: z.string().trim().max(240).optional().default(''),
  vehicleType: vehicleField,
  vehicle: vehicleField,
  availability: z.string().trim().max(200).optional().default(''),
  bio: z.string().trim().max(500).optional().default(''),
});

export const assignmentCreateSchema = z.object({
  requestId: objectId('Choose an accepted request to assign.'),
  volunteerId: objectId('Choose a volunteer.'),
  notes: z.string().trim().max(500, 'Notes are too long.').optional().default(''),
});

export const assignmentCancelSchema = z.object({
  assignmentId: objectId('Choose an assignment.'),
  action: z.literal('cancel'),
  reason: z.string().trim().max(300).optional().default(''),
});

export const taskUpdateSchema = z.object({
  assignmentId: objectId('Choose a task.').optional(),
  id: objectId('Choose a task.').optional(),
  status: z.enum(['accepted', 'on_the_way', 'arrived', 'collected', 'delivered', 'cancelled'], {
    errorMap: () => ({ message: 'Choose a valid task status.' }),
  }),
  note: z.string().trim().max(300).optional().default(''),
});

export const distributionCreateSchema = z.object({
  donationId: objectId('Choose a donation.'),
  quantityDistributed: z.coerce
    .number({ invalid_type_error: 'Enter the quantity distributed.' })
    .positive('Quantity distributed must be more than zero.')
    .max(100000, 'Quantity is too large.'),
  beneficiaries: z.coerce
    .number({ invalid_type_error: 'Enter how many people were served.' })
    .int('Beneficiaries must be a whole number.')
    .min(1, 'Beneficiaries must be at least 1.')
    .max(1000000, 'Beneficiaries count is too large.'),
  location: z.string().trim().min(3, 'Enter where the food was distributed.').max(240),
  area: optionalArea,
  method: z.enum(DISTRIBUTION_METHODS).optional().default('distribution_point'),
  notes: z.string().trim().max(1000, 'Notes are too long.').optional().default(''),
  evidenceUrl: z
    .string()
    .trim()
    .max(600)
    .optional()
    .default('')
    .refine((v) => v === '' || /^https:\/\//.test(v) || /^\/uploads\//.test(v) || /^\/images\//.test(v), {
      message: 'Enter a valid evidence image URL.',
    }),
  distributedAt: z.coerce
    .date({ invalid_type_error: 'Enter a valid distribution date.' })
    .refine((d) => d.getTime() <= Date.now() + 60 * 60 * 1000, {
      message: 'Distribution date cannot be in the future.',
    })
    .optional(),
});

export const reviewCreateSchema = z.object({
  donationId: objectId('Choose a donation to review.'),
  rating: z.coerce
    .number({ invalid_type_error: 'Choose a rating from 1 to 5.' })
    .int('Rating must be a whole number.')
    .min(1, 'Rating must be at least 1.')
    .max(5, 'Rating must be at most 5.'),
  comment: z.string().trim().max(1000, 'Comment is too long.').optional().default(''),
});

export const adminVolunteerActionSchema = z.object({
  id: objectId('Choose a volunteer.'),
  action: z.enum(['approve', 'reject', 'suspend'], {
    errorMap: () => ({ message: 'Choose approve, reject or suspend.' }),
  }),
  note: z.string().trim().max(500).optional().default(''),
});

/* -------------------------------- Audit --------------------------------- */

// models/ActivityLog.js actorRole enum does not include "volunteer" yet
// (outside this partition), so a volunteer actor would fail validation and
// the audit entry would be silently dropped by logActivity. Until that enum
// is extended, volunteer actions are written directly with actorRole
// "system" and the real role preserved in meta.actorRole.
export async function logAudit({ actor, action, entityType = '', entityId = '', description = '', meta = {}, req = null }) {
  if (actor?.role !== 'volunteer') {
    return logActivity({ actor, action, entityType, entityId, description, meta, req });
  }
  try {
    await ActivityLog.create({
      actor: actor.id || actor._id || null,
      actorName: actor.name || 'Volunteer',
      actorRole: 'system',
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      description: String(description).slice(0, 500),
      meta: { ...meta, actorRole: 'volunteer' },
      ip: req ? getClientIp(req) : '',
      userAgent: req?.headers?.get('user-agent')?.slice(0, 300) || '',
    });
  } catch (error) {
    console.error('[activity] Failed to write audit log:', error.message);
  }
}

/* ------------------------------- Volunteers ------------------------------ */

// Accepts either a User id or a VolunteerProfile id (the welfare list exposes
// the user id as `id`; admin screens may hold the profile id).
export async function resolveVolunteer(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  let profile = await VolunteerProfile.findOne({ user: id }).lean();
  if (!profile) profile = await VolunteerProfile.findById(id).lean();
  if (!profile) return null;
  const user = await User.findById(profile.user).select('name email role status createdAt').lean();
  if (!user || user.role !== 'volunteer') return null;
  return { profile, user };
}

export function shapeVolunteer(profile, user, extra = {}) {
  if (!profile) return null;
  return {
    // `id` is the user id so it can be sent straight back as volunteerId.
    id: String(profile.user?._id || profile.user),
    _id: String(profile._id),
    profileId: String(profile._id),
    userId: String(profile.user?._id || profile.user),
    name: user?.name || '',
    email: user?.email || '',
    phone: profile.phone || '',
    area: profile.area || '',
    city: profile.city || 'Karachi',
    vehicle: profile.vehicleType || '',
    vehicleType: profile.vehicleType || '',
    availability: profile.availability || '',
    skills: profile.skills || [],
    bio: profile.bio || '',
    status: profile.status,
    accountStatus: user?.status || '',
    reviewNote: profile.reviewNote || '',
    reviewedAt: profile.reviewedAt || null,
    createdAt: profile.createdAt,
    ...extra,
  };
}

/* ------------------------------ Assignments ------------------------------ */

// ctx: { donation, request, donorUser, donorPhone, org, volunteerUser,
//        volunteerProfile, revealContacts }
// Contact details (donor phone, pickup address) are only included when
// revealContacts is true — i.e. for the assigned volunteer on a live task,
// or the owning organization/admin. Cancelled/delivered tasks hide them.
export function shapeAssignment(a, ctx = {}) {
  const { donation, request, donorUser, donorPhone, org, volunteerUser, volunteerProfile } = ctx;
  const reveal = !!ctx.revealContacts;
  return {
    id: String(a._id),
    _id: String(a._id),
    status: a.status,
    statusLabel: ASSIGNMENT_LABELS[a.status] || a.status,
    notes: a.notes || '',
    requestId: String(a.request),
    donationId: String(a.donation),
    volunteerId: String(a.volunteer),
    organizationId: String(a.organization),
    donorId: String(a.donor),
    history: (a.history || []).map((h) => ({
      status: h.status,
      at: h.at,
      byRole: h.byRole || '',
      note: h.note || '',
    })),
    acceptedAt: a.acceptedAt || null,
    onTheWayAt: a.onTheWayAt || null,
    arrivedAt: a.arrivedAt || null,
    collectedAt: a.collectedAt || null,
    deliveredAt: a.deliveredAt || null,
    cancelledAt: a.cancelledAt || null,
    cancelReason: a.cancelReason || '',
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    donation: donation
      ? {
          id: String(donation._id),
          _id: String(donation._id),
          title: donation.title,
          category: donation.category,
          quantity: request?.requestedQuantity ?? donation.quantity,
          quantityUnit: donation.quantityUnit,
          imageUrl: donation.imageUrl || '',
          status: donation.status,
          pickupArea: donation.pickupArea || '',
          pickupAddress: reveal ? donation.pickupAddress || '' : '',
          pickupWindowStart: donation.pickupWindowStart,
          pickupWindowEnd: donation.pickupWindowEnd,
          specialInstructions: reveal ? donation.specialInstructions || '' : '',
          storageConditions: donation.storageConditions,
        }
      : null,
    donor: {
      id: String(a.donor),
      name: donorUser?.name || '',
      phone: reveal ? donorPhone || '' : '',
    },
    organization: {
      id: String(a.organization),
      orgName: org?.orgName || request?.organizationName || '',
      contactPerson: org?.contactPerson || request?.pickupContactName || '',
      phone: reveal ? org?.phone || request?.pickupContactPhone || '' : '',
      address: reveal ? org?.address || '' : '',
      area: org?.area || '',
    },
    volunteer: volunteerUser
      ? {
          id: String(a.volunteer),
          name: volunteerUser.name || '',
          area: volunteerProfile?.area || '',
          vehicle: volunteerProfile?.vehicleType || '',
          vehicleType: volunteerProfile?.vehicleType || '',
          phone: reveal ? volunteerProfile?.phone || '' : '',
        }
      : { id: String(a.volunteer), name: '', area: '', vehicle: '', vehicleType: '', phone: '' },
    pickupContact: reveal
      ? { name: request?.pickupContactName || '', phone: request?.pickupContactPhone || '' }
      : { name: '', phone: '' },
  };
}

// Batch-loads the related records shapeAssignment needs, keyed by
// assignment id. Reveal rules stay with the caller.
export async function loadAssignmentContexts(assignments) {
  const donationIds = [...new Set(assignments.map((a) => String(a.donation)))];
  const requestIds = [...new Set(assignments.map((a) => String(a.request)))];
  const donorIds = [...new Set(assignments.map((a) => String(a.donor)))];
  const orgIds = [...new Set(assignments.map((a) => String(a.organization)))];
  const volunteerIds = [...new Set(assignments.map((a) => String(a.volunteer)))];

  const [donations, requests, donorUsers, donorProfiles, orgs, volunteerUsers, volunteerProfiles] =
    await Promise.all([
      Donation.find({ _id: { $in: donationIds } }).lean(),
      DonationRequest.find({ _id: { $in: requestIds } }).lean(),
      User.find({ _id: { $in: donorIds } }).select('name').lean(),
      DonorProfile.find({ user: { $in: donorIds } }).select('user phone').lean(),
      WelfareOrganization.find({ user: { $in: orgIds } }).lean(),
      User.find({ _id: { $in: volunteerIds } }).select('name').lean(),
      VolunteerProfile.find({ user: { $in: volunteerIds } }).lean(),
    ]);

  const byId = (rows) => new Map(rows.map((r) => [String(r._id), r]));
  const byUser = (rows) => new Map(rows.map((r) => [String(r.user), r]));
  const donationMap = byId(donations);
  const requestMap = byId(requests);
  const donorUserMap = byId(donorUsers);
  const donorProfileMap = byUser(donorProfiles);
  const orgMap = byUser(orgs);
  const volunteerUserMap = byId(volunteerUsers);
  const volunteerProfileMap = byUser(volunteerProfiles);

  return new Map(
    assignments.map((a) => [
      String(a._id),
      {
        donation: donationMap.get(String(a.donation)) || null,
        request: requestMap.get(String(a.request)) || null,
        donorUser: donorUserMap.get(String(a.donor)) || null,
        donorPhone: donorProfileMap.get(String(a.donor))?.phone || '',
        org: orgMap.get(String(a.organization)) || null,
        volunteerUser: volunteerUserMap.get(String(a.volunteer)) || null,
        volunteerProfile: volunteerProfileMap.get(String(a.volunteer)) || null,
      },
    ])
  );
}

/* ------------------------------ Distributions ---------------------------- */

// Received = the quantity the organization was accepted for. Distributed =
// sum of recorded events. Remaining can never go below zero because the
// create route rejects over-distribution.
export async function distributionSummary({ donationId, organizationId, request }) {
  const rows = await Distribution.aggregate([
    {
      $match: {
        donation: new mongoose.Types.ObjectId(donationId),
        organization: new mongoose.Types.ObjectId(organizationId),
      },
    },
    {
      $group: {
        _id: null,
        distributedQuantity: { $sum: '$quantityDistributed' },
        totalBeneficiaries: { $sum: '$beneficiaries' },
        events: { $sum: 1 },
      },
    },
  ]);
  const receivedQuantity = request?.requestedQuantity ?? 0;
  const distributedQuantity = rows[0]?.distributedQuantity || 0;
  return {
    donationId: String(donationId),
    requestId: request ? String(request._id) : null,
    receivedQuantity,
    distributedQuantity,
    remainingQuantity: Math.max(0, receivedQuantity - distributedQuantity),
    totalBeneficiaries: rows[0]?.totalBeneficiaries || 0,
    events: rows[0]?.events || 0,
  };
}

export function shapeDistribution(d, donation) {
  return {
    id: String(d._id),
    _id: String(d._id),
    donationId: String(d.donation),
    requestId: String(d.request),
    organizationId: String(d.organization),
    donationTitle: donation?.title || '',
    quantityDistributed: d.quantityDistributed,
    quantityUnit: d.quantityUnit,
    beneficiaries: d.beneficiaries,
    location: d.location,
    area: d.area || '',
    method: d.method,
    notes: d.notes || '',
    evidenceUrl: d.evidenceUrl || '',
    distributedAt: d.distributedAt,
    createdAt: d.createdAt,
  };
}

/* -------------------------------- Reviews -------------------------------- */

export function shapeReview(r, reviewerUser, donation) {
  return {
    id: String(r._id),
    _id: String(r._id),
    donationId: String(r.donation),
    donationTitle: donation?.title || '',
    reviewerId: String(r.reviewer),
    reviewerName: reviewerUser?.name || '',
    reviewerRole: r.reviewerRole,
    revieweeId: String(r.reviewee),
    rating: r.rating,
    comment: r.comment || '',
    createdAt: r.createdAt,
  };
}

/* -------------------------------- Rewards -------------------------------- */

const ACHIEVEMENTS = [
  { key: 'first_delivery', label: 'First Delivery', threshold: 1, description: 'Complete your first delivery.' },
  { key: 'helper', label: 'Helping Hand', threshold: 5, description: 'Complete 5 deliveries.' },
  { key: 'reliable_runner', label: 'Reliable Runner', threshold: 10, description: 'Complete 10 deliveries.' },
  { key: 'community_champion', label: 'Community Champion', threshold: 25, description: 'Complete 25 deliveries.' },
  { key: 'food_rescue_pro', label: 'Food Rescue Pro', threshold: 50, description: 'Complete 50 deliveries.' },
  { key: 'foodbridge_legend', label: 'FoodBridge Legend', threshold: 100, description: 'Complete 100 deliveries.' },
];

// Achievements are computed only from verified events: assignments the
// volunteer actually marked delivered (timestamped in history). Nothing is
// seeded or stored as a counter.
export async function computeRewards(volunteerId) {
  const [delivered, activeTasks, totalTasks] = await Promise.all([
    VolunteerAssignment.find({ volunteer: volunteerId, status: 'delivered' })
      .select('deliveredAt')
      .sort({ deliveredAt: 1 })
      .lean(),
    VolunteerAssignment.countDocuments({
      volunteer: volunteerId,
      status: { $in: ['assigned', 'accepted', 'on_the_way', 'arrived', 'collected'] },
    }),
    VolunteerAssignment.countDocuments({ volunteer: volunteerId, status: { $ne: 'cancelled' } }),
  ]);
  const completedTasks = delivered.length;
  const achievements = ACHIEVEMENTS.map((a) => ({
    ...a,
    earned: completedTasks >= a.threshold,
    earnedAt: completedTasks >= a.threshold ? delivered[a.threshold - 1]?.deliveredAt || null : null,
    progress: Math.min(completedTasks, a.threshold),
  }));
  const earned = achievements.filter((a) => a.earned);
  const next = achievements.find((a) => !a.earned) || null;
  return {
    completedTasks,
    activeTasks,
    totalTasks,
    points: completedTasks * 10,
    level: earned.length ? earned[earned.length - 1].label : 'New Volunteer',
    achievements,
    nextAchievement: next
      ? { key: next.key, label: next.label, threshold: next.threshold, remaining: next.threshold - completedTasks }
      : null,
  };
}
