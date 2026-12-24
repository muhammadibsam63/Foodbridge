import mongoose from 'mongoose';
import { NOTIFICATION_CATEGORIES, NOTIFICATION_TYPES } from '../lib/constants.js';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: Object.values(NOTIFICATION_TYPES), default: 'system' },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String, trim: true, maxlength: 300, default: '' },
    category: { type: String, enum: NOTIFICATION_CATEGORIES, default: 'system', index: true },
    // Idempotency key (e.g. expiry reminder per donation). Unique per user
    // when set, so throttled sweeps/retries can never duplicate a reminder.
    dedupeKey: { type: String, trim: true, maxlength: 160, default: null },
    deliveryStatus: { type: String, enum: ['delivered', 'pending_retry', 'failed'], default: 'delivered' },
    retryCount: { type: Number, default: 0, min: 0 },
    lastRetryAt: { type: Date, default: null },
    read: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });
notificationSchema.index(
  { user: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } }
);

export default mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
