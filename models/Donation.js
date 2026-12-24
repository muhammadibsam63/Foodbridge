import mongoose from 'mongoose';
import { ALLERGENS, CATEGORY_VALUES, DONATION_STATUSES, PACKAGING_VALUES, STORAGE_VALUES, UNIT_VALUES } from '../lib/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    from: { type: String, trim: true, maxlength: 40, default: null },
    to: { type: String, trim: true, maxlength: 40, required: true },
    at: { type: Date, default: Date.now },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorRole: { type: String, trim: true, maxlength: 20, default: 'system' },
    note: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 90 },
    category: { type: String, enum: CATEGORY_VALUES, required: true },
    description: { type: String, required: true, trim: true, minlength: 15, maxlength: 1500 },
    descriptionAiGenerated: { type: Boolean, default: false },
    quantity: { type: Number, required: true, min: 0.5, max: 100000 },
    quantityUnit: { type: String, enum: UNIT_VALUES, required: true },
    quantityRemaining: { type: Number, min: 0, default: function defaultRemaining() { return this.quantity; } },
    preparationAt: { type: Date, required: true },
    pickupWindowStart: { type: Date, required: true },
    pickupWindowEnd: { type: Date, required: true },
    storageConditions: { type: String, enum: STORAGE_VALUES, required: true },
    imageUrl: { type: String, trim: true, maxlength: 600, default: '' },
    pickupAddress: { type: String, required: true, trim: true, minlength: 8, maxlength: 240 },
    pickupArea: { type: String, required: true, trim: true, maxlength: 80 },
    city: { type: String, default: 'Karachi', trim: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: undefined },
    },
    specialInstructions: { type: String, trim: true, maxlength: 500, default: '' },
    // Food-safety declaration (2.0, all optional; legacy rows default empty).
    allergens: { type: [{ type: String, enum: ALLERGENS }], default: [] },
    packaging: { type: String, enum: [...PACKAGING_VALUES, ''], default: '' },
    // Alias-friendly prepared time; preparationAt remains the required field.
    preparedAt: { type: Date, default: null },
    handlingInstructions: { type: String, trim: true, maxlength: 500, default: '' },
    qualityNotes: { type: String, trim: true, maxlength: 500, default: '' },
    distributedCount: { type: Number, default: null },
    // Append-only lifecycle audit (backward compatible: legacy rows have []).
    statusHistory: { type: [statusHistorySchema], default: [] },
    disputedAt: { type: Date, default: null },
    disputeReason: { type: String, trim: true, maxlength: 500, default: '' },
    disputedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    safetyAcknowledged: { type: Boolean, required: true, validate: (v) => v === true },
    status: { type: String, enum: DONATION_STATUSES, default: 'available', index: true },
    acceptedRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'DonationRequest', default: null },
    acceptedOrganization: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    publishedAt: { type: Date, default: null },
    acceptedAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    expiredAt: { type: Date, default: null },
    moderationNote: { type: String, trim: true, maxlength: 300, default: '' },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

donationSchema.index({ status: 1, pickupWindowEnd: 1 });
donationSchema.index({ status: 1, pickupArea: 1, category: 1 });
donationSchema.index({ donor: 1, createdAt: -1 });
donationSchema.index({ location: '2dsphere' }, { sparse: true });
donationSchema.index({ title: 'text', description: 'text', pickupArea: 'text' });

export default mongoose.models.Donation || mongoose.model('Donation', donationSchema);
