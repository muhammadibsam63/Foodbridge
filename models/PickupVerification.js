import mongoose from 'mongoose';

const pickupVerificationSchema = new mongoose.Schema(
  {
    donation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true, unique: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'DonationRequest', required: true, unique: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // One-time 6-digit code shown by the donor at handover.
    code: { type: String, required: true, select: false },
    // Random token encoded in the QR link. Single use.
    token: { type: String, required: true, unique: true, select: false },
    status: { type: String, enum: ['active', 'used', 'expired', 'revoked'], default: 'active', index: true },
    issuedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: true },
    usedAt: { type: Date, default: null },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    method: { type: String, enum: ['code', 'qr'], default: 'code' },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

pickupVerificationSchema.index({ status: 1, expiresAt: 1 });

export default mongoose.models.PickupVerification || mongoose.model('PickupVerification', pickupVerificationSchema);
