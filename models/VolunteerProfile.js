import mongoose from 'mongoose';
import { VEHICLE_TYPES } from '../lib/constants.js';

// A volunteer account (User role "volunteer") plus this profile. The profile
// starts as "pending" and only an admin approval makes the volunteer visible
// to welfare organizations for assignment. Completed-task counts are never
// stored here; they are computed from delivered VolunteerAssignment records.
const volunteerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    area: { type: String, trim: true, maxlength: 80, default: '' },
    city: { type: String, default: 'Karachi', trim: true },
    address: { type: String, trim: true, maxlength: 240, default: '' },
    vehicleType: { type: String, enum: [...VEHICLE_TYPES, 'None', ''], default: '' },
    availability: { type: String, trim: true, maxlength: 200, default: '' },
    skills: { type: [{ type: String, trim: true, maxlength: 60 }], default: [] },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      index: true,
    },
    reviewNote: { type: String, trim: true, maxlength: 500, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: Date.now },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

volunteerProfileSchema.index({ status: 1, area: 1, createdAt: -1 });

export default mongoose.models.VolunteerProfile || mongoose.model('VolunteerProfile', volunteerProfileSchema);
