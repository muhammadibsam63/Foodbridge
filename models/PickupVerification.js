import mongoose from 'mongoose';

const pickupVerificationSchema = new mongoose.Schema(
  {
    donation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true, unique: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'DonationRequest', required: true, unique: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Legacy plaintext (pre-2.0 / demo seed). New records never write these;
    // dual-verify migrates them to hash+cipher on first touch, then unsets.
    code: { type: String, default: '', select: false },
    // HMAC hash bound to donation+request+organization+volunteer (verify),
    // AES-GCM cipher for donor re-display only. See lib/pickupSecurity.js.
    codeHash: { type: String, default: '', select: false },
    codeCipher: { type: String, default: '', select: false },
    tokenHash: { type: String, default: '', select: false },
    tokenCipher: { type: String, default: '', select: false },
    // Unbound HMAC of the QR token for O(1) lookup; authorization still
    // requires the bound tokenHash + organization/volunteer match.
    tokenLookupHash: { type: String, default: '', select: false },
    // Assigned volunteer the code/token is bound to (null when none).
    volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    attempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date, default: null },
    lastAttemptAt: { type: Date, default: null },
    // Random token encoded in the QR link. Single use. (legacy plaintext)
    token: { type: String, default: '', select: false },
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
// NOTE: production still has the legacy unique index on `token`; new records
// store a unique non-usable placeholder there (see lib/pickupSecurity.js)
// until that index is dropped. This partial index covers legacy lookups.
pickupVerificationSchema.index(
  { token: 1 },
  { unique: true, partialFilterExpression: { token: { $type: 'string', $ne: '' } } }
);
pickupVerificationSchema.index(
  { tokenLookupHash: 1 },
  { unique: true, partialFilterExpression: { tokenLookupHash: { $type: 'string', $ne: '' } } }
);
pickupVerificationSchema.index(
  { tokenHash: 1 },
  { unique: true, partialFilterExpression: { tokenHash: { $type: 'string', $ne: '' } } }
);

export default mongoose.models.PickupVerification || mongoose.model('PickupVerification', pickupVerificationSchema);
