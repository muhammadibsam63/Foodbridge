import mongoose from 'mongoose';

// One review per participant per donation, only after pickup/completion.
// The reviewee is derived server-side from the reviewer's role
// (donor -> organization, organization -> donor, volunteer -> organization),
// never taken from the request body.
const reviewSchema = new mongoose.Schema(
  {
    donation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true, index: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'DonationRequest', default: null },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reviewerRole: { type: String, enum: ['donor', 'welfare', 'volunteer'], required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

reviewSchema.index({ donation: 1, reviewer: 1 }, { unique: true });
reviewSchema.index({ reviewee: 1, createdAt: -1 });

export default mongoose.models.Review || mongoose.model('Review', reviewSchema);
