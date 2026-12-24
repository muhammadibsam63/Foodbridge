import { z } from 'zod';
import {
  ALLERGENS,
  AREA_NAMES,
  CATEGORY_VALUES,
  NOTIFICATION_CATEGORIES,
  PACKAGING_VALUES,
  REPORT_CATEGORIES,
  REPORT_TARGET_TYPES,
  DONOR_TYPES,
  STORAGE_VALUES,
  UNIT_VALUES,
  VEHICLE_TYPES,
} from './constants.js';
import { checkDonationTiming } from './foodSafety.js';

const PHONE_REGEX = /^(\+92|0)?3\d{2}[\s-]?\d{7}$/;

export const phoneSchema = z
  .string()
  .trim()
  .regex(PHONE_REGEX, 'Enter a valid Pakistani mobile number, for example 0300 1234567.');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be 72 characters or fewer.')
  .regex(/[A-Za-z]/, 'Password must include a letter.')
  .regex(/\d/, 'Password must include a number.');

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address.').max(160);

const nameSchema = z.string().trim().min(2, 'Enter your full name.').max(80, 'Name is too long.');

const oneOf = (values, message) => z.string().refine((v) => values.includes(v), { message });

const text = (min, max, requiredMsg, maxMsg, optional = false) => {
  const base = z.string().trim();
  const rules = min > 0 ? base.min(min, requiredMsg).max(max, maxMsg) : base.max(max, maxMsg);
  return optional ? rules.optional().default('') : rules;
};

/* ----------------------------- Auth ----------------------------- */

// Login accepts an email address or a simple username (for example an admin account name).
const loginIdentifierSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(160)
  .refine(
    (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^[a-z0-9][a-z0-9._-]{2,59}$/.test(v),
    'Enter a valid email address or username.'
  );

export const loginSchema = z.object({
  email: loginIdentifierSchema,
  password: z.string().min(1, 'Enter your password.').max(72, 'Password is too long.'),
});

export const donorRegisterSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  donorType: oneOf(DONOR_TYPES, 'Choose the type of donor you are.'),
  phone: phoneSchema,
  area: oneOf(AREA_NAMES, 'Choose your area in Karachi.'),
  address: text(0, 240, '', 'Address is too long.', true),
  agree: z.literal(true, { errorMap: () => ({ message: 'You must accept the food safety and platform rules.' }) }),
});

export const welfareRegisterSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  orgName: z.string().trim().min(3, 'Enter the organization name.').max(120, 'Organization name is too long.'),
  regNumber: z.string().trim().min(3, 'Enter your registration number.').max(60, 'Registration number is too long.'),
  contactPerson: nameSchema,
  phone: phoneSchema,
  area: oneOf(AREA_NAMES, 'Choose the organization area in Karachi.'),
  address: z.string().trim().min(8, 'Enter the organization address.').max(240, 'Address is too long.'),
  capacityPerDay: z.coerce
    .number({ invalid_type_error: 'Enter your daily capacity.' })
    .int('Daily capacity must be a whole number of meals.')
    .min(1, 'Daily capacity must be at least 1 meal.')
    .max(100000, 'Daily capacity is too large.'),
  foodTypes: z.array(oneOf(CATEGORY_VALUES, 'Choose valid food categories.')).min(1, 'Select at least one food type you can handle.'),
  description: z.string().trim().min(20, 'Describe your organization in at least 20 characters.').max(1200, 'Description is too long.'),
  website: z
    .string()
    .trim()
    .max(200)
    .optional()
    .default('')
    .refine((v) => v === '' || /^https?:\/\/[^\s]+\.[^\s]+/.test(v), 'Enter a full website address starting with https://'),
  agree: z.literal(true, { errorMap: () => ({ message: 'You must confirm that your organization will follow food safety rules.' }) }),
});

export const donorProfileUpdateSchema = z.object({
  name: nameSchema,
  donorType: oneOf(DONOR_TYPES, 'Choose the type of donor you are.'),
  phone: phoneSchema,
  area: oneOf(AREA_NAMES, 'Choose your area in Karachi.'),
  address: text(0, 240, '', 'Address is too long.', true),
  bio: text(0, 400, '', 'Bio is too long.', true),
});

const documentSchema = z.object({
  name: z.string().trim().min(1, 'Document name is required.').max(120),
  url: z.string().trim().min(1, 'Document link is required.').max(500),
});

export const welfareProfileUpdateSchema = z.object({
  name: nameSchema,
  orgName: z.string().trim().min(3, 'Enter the organization name.').max(120, 'Organization name is too long.'),
  regNumber: z.string().trim().min(3, 'Enter your registration number.').max(60),
  contactPerson: nameSchema,
  phone: phoneSchema,
  area: oneOf(AREA_NAMES, 'Choose the organization area in Karachi.'),
  address: z.string().trim().min(8, 'Enter the organization address.').max(240),
  capacityPerDay: z.coerce
    .number({ invalid_type_error: 'Enter your daily capacity.' })
    .int('Daily capacity must be a whole number of meals.')
    .min(1, 'Daily capacity must be at least 1 meal.')
    .max(100000, 'Daily capacity is too large.'),
  foodTypes: z.array(oneOf(CATEGORY_VALUES, 'Choose valid food categories.')).min(1, 'Select at least one food type you can handle.'),
  description: z.string().trim().min(20, 'Describe your organization in at least 20 characters.').max(1200),
  website: z
    .string()
    .trim()
    .max(200)
    .optional()
    .default('')
    .refine((v) => v === '' || /^https?:\/\/[^\s]+\.[^\s]+/.test(v), 'Enter a full website address starting with https://'),
  vehicleType: z.union([z.enum(VEHICLE_TYPES), z.literal('')]).optional().default(''),
  documents: z.array(documentSchema).max(10).optional().default([]),
});

export const adminProfileUpdateSchema = z.object({
  name: nameSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(72),
  newPassword: passwordSchema,
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'This reset link is not valid.'),
  password: passwordSchema,
});

export const verifyEmailSchema = z.object({ token: z.string().trim().min(10, 'This verification link is not valid.') });

export const resendVerificationSchema = z.object({ email: emailSchema });

// Client-side registration schemas (add confirm password + checkbox preprocessing).
export const donorRegisterFormSchema = donorRegisterSchema
  .extend({ confirmPassword: z.string().min(1, 'Confirm your password.') })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const welfareRegisterFormSchema = welfareRegisterSchema
  .extend({
    confirmPassword: z.string().min(1, 'Confirm your password.'),
    foodTypes: z.preprocess(
      (v) => (Array.isArray(v) ? v : []),
      z.array(oneOf(CATEGORY_VALUES, 'Choose valid food categories.')).min(1, 'Select at least one food type you can handle.')
    ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

/* --------------------------- Donations --------------------------- */

const imageUrlSchema = z
  .string()
  .trim()
  .max(600, 'Image URL is too long.')
  .optional()
  .default('')
  .refine(
    (v) => v === '' || /^https:\/\//.test(v) || /^\/images\//.test(v) || /^\/uploads\//.test(v),
    'Enter a valid image URL.'
  );

const donationFields = {
  title: z.string().trim().min(4, 'Give the donation a clear title (at least 4 characters).').max(90, 'Title is too long.'),
  category: oneOf(CATEGORY_VALUES, 'Choose a food category.'),
  description: z.string().trim().min(15, 'Add a description of at least 15 characters.').max(1500, 'Description is too long.'),
  descriptionAiGenerated: z.boolean().optional().default(false),
  quantity: z.coerce
    .number({ invalid_type_error: 'Enter a valid quantity.' })
    .positive('Quantity must be more than zero.')
    .max(100000, 'Quantity is too large.'),
  quantityUnit: oneOf(UNIT_VALUES, 'Choose a quantity unit.'),
  preparationAt: z.coerce.date({ invalid_type_error: 'Enter the preparation date and time.' }),
  pickupWindowStart: z.coerce.date({ invalid_type_error: 'Enter the pickup window start.' }),
  pickupWindowEnd: z.coerce.date({ invalid_type_error: 'Enter the pickup window end.' }),
  storageConditions: oneOf(STORAGE_VALUES, 'Choose how the food is stored.'),
  imageUrl: imageUrlSchema,
  pickupAddress: z
    .string()
    .trim()
    .min(8, 'Enter the full pickup address. It stays private until you accept a request.')
    .max(240, 'Address is too long.'),
  pickupArea: oneOf(AREA_NAMES, 'Choose the pickup area in Karachi.'),
  specialInstructions: text(0, 500, '', 'Instructions are too long.', true),
  // Food-safety declaration (optional, backward compatible).
  allergens: z.array(oneOf(ALLERGENS, 'Choose valid allergens.')).max(12).optional().default([]),
  packaging: z.union([oneOf(PACKAGING_VALUES, 'Choose a packaging type.'), z.literal('')]).optional().default(''),
  preparedAt: z.preprocess(
    (v) => (v === '' || v == null ? undefined : v),
    z.coerce.date({ invalid_type_error: 'Enter a valid prepared date and time.' }).optional()
  ),
  handlingInstructions: text(0, 500, '', 'Handling instructions are too long.', true),
  qualityNotes: text(0, 500, '', 'Quality notes are too long.', true),
  safetyAcknowledged: z.literal(true, {
    errorMap: () => ({ message: 'Confirm that the food details are accurate and the food is safe to donate.' }),
  }),
  lat: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().min(-90).max(90).optional()),
  lng: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().min(-180).max(180).optional()),
};

export const donationSchema = z
  .object({
    ...donationFields,
    action: z.enum(['publish', 'draft']).optional().default('publish'),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'draft') return;
    const { errors } = checkDonationTiming(data);
    for (const [field, message] of Object.entries(errors)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
    }
  });

/* --------------------------- Requests --------------------------- */

export const requestCreateSchema = z.object({
  requestedQuantity: z.coerce
    .number({ invalid_type_error: 'Enter the quantity you can collect.' })
    .positive('Requested quantity must be more than zero.')
    .max(100000, 'Requested quantity is too large.'),
  collectionNotes: text(0, 500, '', 'Notes are too long.', true),
  pickupContactName: z.string().trim().min(2, 'Enter the name of the person who will collect the food.').max(80),
  pickupContactPhone: phoneSchema,
  vehicleType: z.union([z.enum(VEHICLE_TYPES), z.literal('')]).optional().default(''),
});

export const requestRespondSchema = z.object({
  action: z.enum(['approve', 'reject'], { errorMap: () => ({ message: 'Choose approve or reject.' }) }),
  note: text(0, 300, '', 'Note is too long.', true),
});

export const verifyPickupSchema = z
  .object({
    requestId: z.string().trim().optional(),
    code: z.string().trim().optional(),
    token: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    const hasToken = !!data.token;
    const hasCode = !!data.code && /^\d{6}$/.test(data.code);
    if (!hasToken && !(hasCode && data.requestId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['code'],
        message: 'Enter the 6-digit code from the donor, or scan the donor QR code.',
      });
    }
    if (data.code && !/^\d{6}$/.test(data.code)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['code'], message: 'The pickup code must be 6 digits.' });
    }
  });

export const completeDistributionSchema = z.object({
  distributionNotes: text(0, 400, '', 'Notes are too long.', true),
  distributedCount: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
    z.number({ invalid_type_error: 'Enter a valid number of people served.' }).int('Use a whole number.').min(1,'People served must be at least 1.').max(1_000_000).optional()
  ),
});

/* ---------------------------- Profile ---------------------------- */

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  email: emailSchema,
  subject: z.string().trim().min(3, 'Enter a subject.').max(140),
  message: z.string().trim().min(10, 'Write a message of at least 10 characters.').max(2000, 'Message is too long.'),
});

export const settingsSchema = z.object({
  contactEmail: emailSchema,
  contactPhone: z.string().trim().min(5, 'Enter a contact phone number.').max(40),
  supportHours: z.string().trim().min(3, 'Enter support hours.').max(120),
  officeAddress: z.string().trim().min(5, 'Enter the office address.').max(200),
  announcement: text(0, 240, '', 'Announcement is too long.', true),
});

/* ------------------------------ AI ------------------------------ */

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, 'Type a message.').max(1000, 'Message is too long.'),
  conversationId: z.string().trim().optional(),
});

export const aiDescribeSchema = z.object({
  title: z.string().trim().min(2, 'Enter a title first.').max(90),
  category: oneOf(CATEGORY_VALUES, 'Choose a category first.'),
  quantity: z.coerce.number().positive().max(100000).optional(),
  quantityUnit: oneOf(UNIT_VALUES, 'Choose a unit.').optional(),
  preparationAt: z.string().optional().default(''),
  pickupWindowStart: z.string().optional().default(''),
  pickupWindowEnd: z.string().optional().default(''),
  storageConditions: oneOf(STORAGE_VALUES, 'Choose a storage condition first.').optional(),
  pickupArea: z.string().optional().default(''),
  specialInstructions: z.string().optional().default(''),
  extraNotes: z.string().trim().max(400, 'Notes are too long.').optional().default(''),
});

export const aiSafetySchema = z.object({
  title: z.string().trim().max(90).optional().default(''),
  category: oneOf(CATEGORY_VALUES, 'Choose a category.'),
  storageConditions: oneOf(STORAGE_VALUES, 'Choose a storage condition.'),
  preparationAt: z.string().optional().default(''),
  pickupWindowStart: z.string().optional().default(''),
  pickupWindowEnd: z.string().optional().default(''),
  quantity: z.coerce.number().positive().max(100000).optional(),
  quantityUnit: oneOf(UNIT_VALUES, 'Choose a unit.').optional(),
  specialInstructions: z.string().trim().max(500).optional().default(''),
});


/* --------------------- Reports / preferences / config --------------------- */

export const reportCreateSchema = z.object({
  targetType: oneOf(REPORT_TARGET_TYPES, 'Choose what you are reporting.'),
  targetId: z.string().trim().max(80).optional().default(''),
  category: oneOf(REPORT_CATEGORIES, 'Choose a report category.'),
  description: z.string().trim().min(10, 'Describe the issue in at least 10 characters.').max(1500),
});

export const reportResolveSchema = z.object({
  status: z.enum(['reviewing', 'resolved', 'dismissed'], {
    errorMap: () => ({ message: 'Choose reviewing, resolved or dismissed.' }),
  }),
  resolutionNote: text(0, 500, '', 'Resolution note is too long.', true),
});

export const notificationPreferencesSchema = z.object(
  Object.fromEntries(NOTIFICATION_CATEGORIES.map((c) => [c, z.boolean().optional()]))
);

export const disputeCreateSchema = z.object({
  reason: z.string().trim().min(10, 'Explain the dispute in at least 10 characters.').max(500),
});

export const disputeResolveSchema = z.object({
  resolution: z.enum(['completed', 'cancelled', 'ready_for_pickup', 'picked_up', 'accepted', 'available', 'expired']),
  note: text(0, 300, '', 'Note is too long.', true),
});

// Whitelisted platform config (admin only). Unknown keys are stripped.
export const platformConfigSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  registrationsOpen: z.boolean().optional(),
  announcement: z.string().trim().max(240, 'Announcement is too long.').optional(),
  maxDonationQuantity: z.coerce.number().int().min(1).max(100000).optional(),
  pickupCodeMaxAttempts: z.coerce.number().int().min(3).max(20).optional(),
  expiryReminderHours: z.coerce.number().int().min(1).max(72).optional(),
});
