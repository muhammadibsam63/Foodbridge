import mongoose from 'mongoose';
import { DONOR_TYPES } from '../lib/constants.js';

const donorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    donorType: { type: String, enum: DONOR_TYPES, default: 'Household' },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    address: { type: String, trim: true, maxlength: 240, default: '' },
    area: { type: String, trim: true, maxlength: 80, default: '' },
    city: { type: String, default: 'Karachi', trim: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    bio: { type: String, trim: true, maxlength: 400, default: '' },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export default mongoose.models.DonorProfile || mongoose.model('DonorProfile', donorProfileSchema);
