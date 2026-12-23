import mongoose from 'mongoose';
import { UNIT_VALUES } from '../lib/constants.js';

export const DISTRIBUTION_METHODS = [
  'community_kitchen',
  'distribution_point',
  'door_to_door',
  'shelter_delivery',
  'partner_organization',
  'other',
];

// One distribution event. A picked-up donation may be handed out in several
// partial events; received/distributed/remaining are computed from the
// accepted request quantity minus the sum of these events (see
// lib/volunteer.js distributionSummary). The pre-existing completion endpoint
// (POST /api/requests/[id]/complete) still marks the donation completed.
const distributionSchema = new mongoose.Schema(
  {
    donation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true, index: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'DonationRequest', required: true, index: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quantityDistributed: { type: Number, required: true, min: 0.01, max: 100000 },
    quantityUnit: { type: String, enum: UNIT_VALUES, required: true },
    beneficiaries: { type: Number, required: true, min: 1, max: 1000000 },
    location: { type: String, required: true, trim: true, minlength: 3, maxlength: 240 },
    area: { type: String, trim: true, maxlength: 80, default: '' },
    method: { type: String, enum: DISTRIBUTION_METHODS, default: 'distribution_point' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    evidenceUrl: { type: String, trim: true, maxlength: 600, default: '' },
    distributedAt: { type: Date, default: Date.now },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

distributionSchema.index({ organization: 1, createdAt: -1 });
distributionSchema.index({ donation: 1, organization: 1, createdAt: -1 });

export default mongoose.models.Distribution || mongoose.model('Distribution', distributionSchema);
