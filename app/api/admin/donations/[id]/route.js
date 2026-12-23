import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import VolunteerAssignment from '@/models/VolunteerAssignment';
import Distribution from '@/models/Distribution';
import ActivityLog from '@/models/ActivityLog';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, handleError } from '@/lib/api';
import { fullDonation } from '@/lib/shapes';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

// Admin-only complete trace for one donation: donor, organization, every
// request, pickup verification (code/token never included), volunteer
// assignments with history, distribution events, and a merged chronological
// activity timeline.
export async function GET(req, { params }) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);

  try {
    await connectDB();
    const donation = await Donation.findById(id).lean();
    if (!donation) return fail('Donation not found.', 404);

    const [requests, pickup, assignments, distributions] = await Promise.all([
      DonationRequest.find({ donation: id }).sort({ createdAt: 1 }).lean(),
      PickupVerification.findOne({ donation: id })
        .select('donation request donor organization status issuedAt expiresAt usedAt verifiedBy method createdAt')
        .lean(),
      VolunteerAssignment.find({ donation: id }).sort({ createdAt: 1 }).lean(),
      Distribution.find({ donation: id }).sort({ distributedAt: 1 }).lean(),
    ]);

    const relatedIds = [
      String(id),
      ...requests.map((r) => String(r._id)),
      ...assignments.map((a) => String(a._id)),
      ...distributions.map((d) => String(d._id)),
      ...(pickup ? [String(pickup._id)] : []),
    ];
    const activity = await ActivityLog.find({
      $or: [{ entityId: { $in: relatedIds } }, { 'meta.donationId': String(id) }],
    })
      .sort({ createdAt: 1 })
      .limit(500)
      .lean();

    const userIds = [
      donation.donor,
      donation.acceptedOrganization,
      ...requests.map((r) => r.organization),
      ...assignments.map((a) => a.volunteer),
      pickup?.verifiedBy,
    ].filter(Boolean);
    const [users, orgs] = await Promise.all([
      User.find({ _id: { $in: userIds } }).select('name email role').lean(),
      WelfareOrganization.find({ user: { $in: userIds } }).select('user orgName area verificationStatus').lean(),
    ]);
    const userMap = new Map(users.map((u) => [String(u._id), u]));
    const orgMap = new Map(orgs.map((o) => [String(o.user), o]));

    const timeline = [];
    const push = (at, label, detail = '') => {
      if (at) timeline.push({ at: new Date(at).toISOString(), label, detail });
    };
    push(donation.createdAt, 'Donation created', donation.title);
    push(donation.publishedAt, 'Published');
    for (const r of requests) {
      push(r.createdAt, 'Request created', `${r.organizationName || orgMap.get(String(r.organization))?.orgName || 'Organization'} requested ${r.requestedQuantity} ${donation.quantityUnit}`);
      push(r.respondedAt, `Request ${r.status}`, r.donorResponseNote || '');
      push(r.readyAt, 'Marked ready for pickup');
      push(r.pickedUpAt, 'Picked up');
      push(r.completedAt, 'Request completed');
    }
    if (pickup) {
      push(pickup.issuedAt, 'Pickup code issued', `Status: ${pickup.status}`);
      push(pickup.usedAt, 'Pickup verified', pickup.method === 'qr' ? 'Via QR code' : 'Via 6-digit code');
    }
    for (const a of assignments) {
      for (const h of a.history || []) push(h.at, `Volunteer: ${h.status}`, h.note || '');
    }
    for (const d of distributions) {
      push(d.distributedAt, 'Distribution recorded', `${d.quantityDistributed} ${d.quantityUnit} to ${d.beneficiaries} people at ${d.location}`);
    }
    push(donation.expiredAt, 'Donation expired');
    push(donation.cancelledAt, 'Donation cancelled');
    push(donation.completedAt, 'Donation completed');
    for (const log of activity) push(log.createdAt, log.action, log.description);
    timeline.sort((a, b) => new Date(a.at) - new Date(b.at));

    return ok(
      serialize({
        donation: {
          ...fullDonation(donation),
          donorName: userMap.get(String(donation.donor))?.name || '',
          acceptedOrganizationName: donation.acceptedOrganization
            ? orgMap.get(String(donation.acceptedOrganization))?.orgName || userMap.get(String(donation.acceptedOrganization))?.name || ''
            : '',
        },
        requests,
        pickup: pickup
          ? { ...pickup, verifiedByName: pickup.verifiedBy ? userMap.get(String(pickup.verifiedBy))?.name || '' : '' }
          : null,
        assignments: assignments.map((a) => ({
          ...a,
          volunteerName: userMap.get(String(a.volunteer))?.name || '',
        })),
        distributions,
        activity,
        timeline,
      })
    );
  } catch (error) {
    return handleError(error);
  }
}
