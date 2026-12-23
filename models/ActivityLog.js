import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    actorName: { type: String, trim: true, maxlength: 120, default: 'System' },
    actorRole: { type: String, enum: ['donor', 'welfare', 'volunteer', 'admin', 'system'], default: 'system' },
    action: { type: String, required: true, trim: true, maxlength: 80, index: true },
    entityType: { type: String, trim: true, maxlength: 40, default: '' },
    entityId: { type: String, trim: true, maxlength: 80, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    ip: { type: String, trim: true, maxlength: 80, default: '' },
    userAgent: { type: String, trim: true, maxlength: 300, default: '' },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ entityType: 1, entityId: 1 });

export default mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
