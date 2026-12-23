import mongoose from 'mongoose';
import { CATEGORY_VALUES, VEHICLE_TYPES } from '../lib/constants.js';

const documentSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    url: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const organizationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    orgName: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    regNumber: { type: String, required: true, trim: true, maxlength: 60 },
    contactPerson: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    website: { type: String, trim: true, maxlength: 200, default: '' },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 1200 },
    address: { type: String, required: true, trim: true, maxlength: 240 },
    area: { type: String, required: true, trim: true, maxlength: 80 },
    city: { type: String, default: 'Karachi', trim: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    capacityPerDay: { type: Number, required: true, min: 1, max: 100000 },
    foodTypes: { type: [{ type: String, enum: CATEGORY_VALUES }], default: [] },
    vehicleType: { type: String, enum: [...VEHICLE_TYPES, ''], default: '' },
    documents: { type: [documentSchema], default: [] },
    verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    verificationNote: { type: String, trim: true, maxlength: 500, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: Date.now },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

organizationSchema.index({ verificationStatus: 1, createdAt: -1 });

export default mongoose.models.WelfareOrganization || mongoose.model('WelfareOrganization', organizationSchema);
