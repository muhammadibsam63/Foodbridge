import {z} from 'zod';
import {AREAS,CATEGORIES,UNITS} from './constants.js';
export const emailSchema=z.string().trim().toLowerCase().email('Enter a valid email address');
export const passwordSchema=z.string().min(8,'Password must be at least 8 characters').max(128);
export const registerDonorSchema=z.object({name:z.string().trim().min(2).max(120),email:emailSchema,password:passwordSchema,phone:z.string().trim().max(30).optional().default(''),area:z.enum(AREAS),donorType:z.enum(['Individual','Restaurant','Hotel','Bakery','Caterer','Grocery','Other']).default('Individual'),businessName:z.string().trim().max(140).optional().default('')});
export const registerWelfareSchema=z.object({name:z.string().trim().min(2).max(120),email:emailSchema,password:passwordSchema,phone:z.string().trim().max(30).optional().default(''),organizationName:z.string().trim().min(2).max(160),registrationNumber:z.string().trim().max(80).optional().default(''),contactPerson:z.string().trim().max(120).optional().default(''),area:z.enum(AREAS),address:z.string().trim().max(300).optional().default(''),capacityPerDay:z.coerce.number().int().min(1).max(100000).default(100),description:z.string().trim().max(1000).optional().default(''),documentNote:z.string().trim().max(500).optional().default('')});
export const loginSchema=z.object({email:emailSchema,password:z.string().min(1).max(128)});
export const donationSchema=z.object({
 title:z.string().trim().min(3,'Title is too short').max(140),category:z.enum(CATEGORIES),
 description:z.string().trim().min(10,'Please describe the food (at least 10 characters)').max(2000),
 quantity:z.coerce.number().positive('Quantity must be more than zero').max(100000),unit:z.enum(UNITS),
 preparedAt:z.coerce.date(),pickupFrom:z.coerce.date(),pickupUntil:z.coerce.date(),
 expiryAt:z.coerce.date().optional().nullable(),storageConditions:z.string().trim().max(300).optional().default(''),
 imageUrl:z.string().trim().max(1000).optional().default(''),area:z.enum(AREAS),
 pickupAddress:z.string().trim().min(5,'Pickup address is required').max(300),
 specialInstructions:z.string().trim().max(600).optional().default(''),
 status:z.enum(['Draft','Available']).default('Available')
}).refine(d=>d.pickupUntil>d.pickupFrom,{message:'Pickup end time must be after the start time',path:['pickupUntil']})
 .refine(d=>!d.expiryAt||d.expiryAt>d.preparedAt,{message:'Expiry must be after preparation time',path:['expiryAt']});
export const requestSchema=z.object({quantity:z.coerce.number().positive('Quantity must be more than zero').max(100000),collectionDetails:z.string().trim().max(600).optional().default(''),plannedPickupAt:z.coerce.date().optional().nullable()});
export const contactSchema=z.object({name:z.string().trim().min(2).max(120),email:emailSchema,subject:z.string().trim().max(160).optional().default(''),message:z.string().trim().min(5).max(3000)});
export function zodError(err){const first=err?.issues?.[0];return first?first.message:'Please check the form and try again.';}
export function safeSearchRegex(q){return new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');}
