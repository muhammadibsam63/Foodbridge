import mongoose from 'mongoose';
import { ROLES } from '../lib/constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
      // Email address or simple username (usernames are allowed for accounts such as the admin login).
      match: [/^([^\s@]+@[^\s@]+\.[^\s@]+|[a-z0-9][a-z0-9._-]{2,59})$/, 'Enter a valid email address or username.'],
    },
    passwordHash: { type: String, required: true, select: false },
    // "volunteer" is added here until lib/constants.js ROLES gains it; the
    // enum must accept it or volunteer registration/demo sync cannot save.
    role: { type: String, enum: [...Object.values(ROLES), 'volunteer'], required: true, index: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    suspendedReason: { type: String, default: '', maxlength: 300 },
    suspendedAt: { type: Date, default: null },
    emailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    passwordChangedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    // Per-category notification opt-outs (true = receive). 'account' is
    // security-critical and is always delivered regardless of this flag.
    notificationPreferences: {
      requests: { type: Boolean, default: true },
      pickups: { type: Boolean, default: true },
      donations: { type: Boolean, default: true },
      reminders: { type: Boolean, default: true },
      account: { type: Boolean, default: true },
      system: { type: Boolean, default: true },
    },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ status: 1 });

export default mongoose.models.User || mongoose.model('User', userSchema);
