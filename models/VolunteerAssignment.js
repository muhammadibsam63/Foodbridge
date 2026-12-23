import mongoose from 'mongoose';

export const ASSIGNMENT_STATUSES = [
  'assigned',
  'accepted',
  'on_the_way',
  'arrived',
  'collected',
  'delivered',
  'cancelled',
];

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ASSIGNMENT_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    byRole: { type: String, trim: true, maxlength: 20, default: '' },
    note: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: false }
);

// One welfare organization assigns one approved volunteer to collect an
// accepted donation request from the donor and deliver it to the organization.
// This lifecycle is deliberately separate from pickup-code verification: a
// volunteer marking "collected"/"delivered" never bypasses the welfare
// organization's pickup verification or distribution recording.
const volunteerAssignmentSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'DonationRequest', required: true },
    donation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true, index: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ASSIGNMENT_STATUSES, default: 'assigned', index: true },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    history: { type: [historySchema], default: [] },
    acceptedAt: { type: Date, default: null },
    onTheWayAt: { type: Date, default: null },
    arrivedAt: { type: Date, default: null },
    collectedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    cancelReason: { type: String, trim: true, maxlength: 300, default: '' },
    // True only for records created by the isolated demo seed (lib/demoSeed.js).
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

// At most one non-cancelled assignment per request, so a request can be
// re-assigned after a cancellation/decline but never double-assigned.
volunteerAssignmentSchema.index(
  { request: 1 },
  { unique: true, partialFilterExpression: { status: { $nin: ['cancelled'] } } }
);
volunteerAssignmentSchema.index({ volunteer: 1, status: 1, createdAt: -1 });
volunteerAssignmentSchema.index({ organization: 1, status: 1, createdAt: -1 });
volunteerAssignmentSchema.index({ volunteer: 1, deliveredAt: 1 });

export default mongoose.models.VolunteerAssignment ||
  mongoose.model('VolunteerAssignment', volunteerAssignmentSchema);
