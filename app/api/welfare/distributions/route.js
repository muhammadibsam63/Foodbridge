import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Distribution from '@/models/Distribution';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import { requireUser, ok, fail, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notify } from '@/lib/notifications';
import { distributionCreateSchema, distributionSummary, logAudit, shapeDistribution } from '@/lib/volunteer';
import { transitionUpdate } from '@/lib/lifecycle';

export const dynamic = 'force-dynamic';

// Distribution events for the signed-in welfare organization. A picked-up (or
// already completed) donation assigned to this organization can be handed
// out in several partial events; the running received/distributed/remaining
// totals are computed from the accepted request quantity and these events,
// and over-distribution is rejected. Recording events does not complete the
// donation — the existing POST /api/requests/[id]/complete endpoint remains
// the completion step (response flags readyToComplete when nothing remains).

async function findOwnedDonation(userId, donationId) {
  const donation = await Donation.findById(donationId).lean();
  if (!donation) return { error: fail('Donation not found.', 404) };
  const request = await DonationRequest.findOne({
    donation: donation._id,
    organization: userId,
    status: { $in: ['approved', 'completed'] },
  }).lean();
  if (!request || String(donation.acceptedOrganization || '') !== String(userId)) {
    return { error: fail('This donation is not assigned to your organization.', 404) };
  }
  return { donation, request };
}

export async function GET(req) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const donationId = searchParams.get('donationId');

    if (donationId) {
      if (!mongoose.isValidObjectId(donationId)) return fail('Donation not found.', 404);
      const { donation, request, error } = await findOwnedDonation(auth.user.id, donationId);
      if (error) return error;
      const events = await Distribution.find({ donation: donation._id, organization: auth.user.id })
        .sort({ distributedAt: -1, createdAt: -1 })
        .lean();
      const summary = await distributionSummary({
        donationId: donation._id,
        organizationId: auth.user.id,
        request,
      });
      return ok({
        distributions: events.map((d) => shapeDistribution(d, donation)),
        summary: {
          ...summary,
          quantityUnit: donation.quantityUnit,
          donationStatus: donation.status,
          readyToComplete: summary.remainingQuantity <= 0 && donation.status === 'picked_up',
        },
      });
    }

    const events = await Distribution.find({ organization: auth.user.id })
      .sort({ distributedAt: -1, createdAt: -1 })
      .limit(100)
      .lean();
    const donationIds = [...new Set(events.map((d) => String(d.donation)))];
    const donations = await Donation.find({ _id: { $in: donationIds } }).select('title quantityUnit status').lean();
    const donationMap = new Map(donations.map((d) => [String(d._id), d]));
    return ok({
      distributions: events.map((d) => shapeDistribution(d, donationMap.get(String(d.donation)))),
      totals: {
        events: events.length,
        totalBeneficiaries: events.reduce((sum, d) => sum + (d.beneficiaries || 0), 0),
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'welfare-distribution', { limit: 120, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = distributionCreateSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    const { donation, request, error: ownershipError } = await findOwnedDonation(auth.user.id, data.donationId);
    if (ownershipError) return ownershipError;
    if (donation.status === 'completed') return fail('This donation is already completed. No more distribution can be recorded.', 409);
    if (donation.status !== 'picked_up') {
      return fail('Verify the pickup first. Distribution can only be recorded after the food is picked up.', 409);
    }

    const before = await distributionSummary({
      donationId: donation._id,
      organizationId: auth.user.id,
      request,
    });
    if (data.quantityDistributed > before.remainingQuantity + 1e-9) {
      return fail(
        before.remainingQuantity <= 0
          ? 'This donation has already been fully distributed.'
          : `That is more than the remaining quantity. Only ${before.remainingQuantity} ${donation.quantityUnit} remain to distribute.`,
        409,
        { summary: { ...before, quantityUnit: donation.quantityUnit } }
      );
    }

    const event = await Distribution.create({
      donation: donation._id,
      request: request._id,
      organization: auth.user.id,
      recordedBy: auth.user.id,
      quantityDistributed: data.quantityDistributed,
      quantityUnit: donation.quantityUnit,
      beneficiaries: data.beneficiaries,
      location: data.location,
      area: data.area || '',
      method: data.method,
      notes: data.notes || '',
      evidenceUrl: data.evidenceUrl || '',
      distributedAt: data.distributedAt || new Date(),
    });

    const summary = await distributionSummary({
      donationId: donation._id,
      organizationId: auth.user.id,
      request,
    });
    const readyToComplete = summary.remainingQuantity <= 0 && donation.status === 'picked_up';
    let completedNow = false;
    if (readyToComplete) {
      const now = new Date();
      const upd = await Donation.findOneAndUpdate(
        { _id: donation._id, status: 'picked_up' },
        transitionUpdate('picked_up', 'completed', auth.user, { completedAt: now, distributedCount: summary.totalBeneficiaries }, 'Distribution completed'),
        { new: true }
      ).lean();
      if (upd) {
        completedNow = true;
        await DonationRequest.findOneAndUpdate({ _id: request._id, status: 'approved' }, { $set: { status: 'completed', completedAt: now, distributedCount: summary.totalBeneficiaries } });
      }
    }

    await notify(donation.donor, {
      type: NOTIFICATION_TYPES.DONATION_COMPLETED,
      title: 'Food distributed',
      message: `${request.organizationName || 'The organization'} distributed ${data.quantityDistributed} ${donation.quantityUnit} of "${donation.title}" to ${data.beneficiaries} people at ${data.location}.`,
      link: '/donor/history',
    });

    await logAudit({
      actor: auth.user,
      action: 'distribution.record',
      entityType: 'Distribution',
      entityId: event._id,
      description: `Distributed ${data.quantityDistributed} ${donation.quantityUnit} of "${donation.title}" to ${data.beneficiaries} beneficiaries at ${data.location}`,
      meta: {
        donationId: String(donation._id),
        quantityDistributed: data.quantityDistributed,
        beneficiaries: data.beneficiaries,
        method: data.method,
        remainingQuantity: summary.remainingQuantity,
      },
      req,
    });

    return ok(
      {
        distribution: shapeDistribution(event.toObject(), donation),
        summary: { ...summary, quantityUnit: donation.quantityUnit, donationStatus: completedNow ? 'completed' : donation.status, readyToComplete, completed: completedNow },
        message: readyToComplete
          ? 'Distribution recorded. The donation is now complete.'
          : `Distribution recorded. ${summary.remainingQuantity} ${donation.quantityUnit} remain to distribute.`,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
