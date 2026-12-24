import mongoose from 'mongoose';
import { REPORT_CATEGORIES, REPORT_STATUSES, REPORT_TARGET_TYPES } from '../lib/constants.js';

// Abuse / safety report filed by a signed-in user, worked by admins.
// targetId is a string so it can reference donations, users, organizations
// or requests without a polymorphic ref.
const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reporterRole: { type: String, enum: ['donor', 'welfare', 'volunteer', 'admin'], required: true },
    targetType: { type: String, enum: REPORT_TARGET_TYPES, required: true },
    targetId: { type: String, trim: true, maxlength: 80, default: '' },
    category: { type: String, enum: REPORT_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1500 },
    status: { type: String, enum: REPORT_STATUSES, default: 'open', index: true },
    resolutionNote: { type: String, trim: true, maxlength: 500, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ targetType: 1, targetId: 1 });

export default mongoose.models.Report || mongoose.model('Report', reportSchema);
