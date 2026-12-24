import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, fail, handleError, checkRate } from '@/lib/api';
import { publicDonation } from '@/lib/shapes';
import { getSmartMatchRecommendations, rankDonationsForOrganization, MATCH_WEIGHTS } from '@/services/matchingService';
import { explainMatchesDetailed } from '@/services/aiService';
import { isAiConfigured } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

// Smart matching recommendations (explainable deterministic scoring).
//  - Donor/admin with ?donationId= : ranked approved organizations for that
//    donation (donor must own it). ?explain=1 adds narration — AI when
//    configured, labelled basic-mode text otherwise.
//  - Welfare without donationId: ranked live donations for their own
//    approved organization.
export async function GET(req) {
  const auth = await requireUser(['donor', 'welfare', 'admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'ai-matching', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { searchParams } = new URL(req.url);
    const donationId = searchParams.get('donationId');
    const limit = Math.min(12, Math.max(1, parseInt(searchParams.get('limit') || '5', 10) || 5));
    await connectDB();

    if (donationId) {
      if (auth.user.role === 'welfare') return fail('You do not have permission to do this.', 403);
      if (!mongoose.isValidObjectId(donationId)) return fail('Donation not found.', 404);
      const donation = await Donation.findById(donationId).lean();
      if (!donation) return fail('Donation not found.', 404);
      if (auth.user.role !== 'admin' && String(donation.donor) !== auth.user.id) {
        return fail('Donation not found.', 404);
      }

      const { matches, method, weights } = await getSmartMatchRecommendations(donation, { limit });
      let explanation = null;
      if (searchParams.get('explain') === '1' && matches.length) {
        explanation = await explainMatchesDetailed(donation, matches, { actor: auth.user, req });
      }

      return ok({
        kind: 'organizations_for_donation',
        donation: {
          _id: String(donation._id),
          title: donation.title,
          pickupArea: donation.pickupArea,
          category: donation.category,
          quantity: donation.quantity,
          quantityUnit: donation.quantityUnit,
        },
        matches,
        method,
        weights,
        explanation: explanation?.explanation || '',
        mode: explanation?.mode || 'basic',
        aiUsed: explanation?.aiUsed || false,
        label: explanation?.label || 'Basic mode (deterministic scoring)',
        aiConfigured: isAiConfigured(),
      });
    }

    if (auth.user.role !== 'welfare') {
      return fail('Provide a donationId to get organization recommendations.', 422);
    }
    const org = await WelfareOrganization.findOne({ user: auth.user.id }).lean();
    if (!org) return fail('Organization profile not found.', 404);
    if (org.verificationStatus !== 'approved') {
      return ok({
        kind: 'donations_for_organization',
        recommendations: [],
        eligible: false,
        message: 'Recommendations appear after an admin verifies your organization.',
        mode: 'basic',
        aiUsed: false,
      });
    }

    const live = await Donation.find({ status: 'available', pickupWindowEnd: { $gt: new Date() } })
      .limit(150)
      .lean();
    const ranked = rankDonationsForOrganization(org, live, { limit });

    return ok({
      kind: 'donations_for_organization',
      eligible: true,
      organizationArea: org.area,
      recommendations: ranked.map((r) => ({
        donation: publicDonation(r.donation),
        score: r.score,
        breakdown: r.breakdown,
        distanceKm: r.distanceKm,
        hoursLeft: r.hoursLeft,
        reasons: r.reasons,
      })),
      method:
        'Deterministic scoring: proximity/area, category fit, quantity vs daily capacity, and expiry urgency, rescaled to 100.',
      weights: MATCH_WEIGHTS,
      mode: 'basic',
      aiUsed: false,
      label: 'Basic mode (deterministic scoring)',
      aiConfigured: isAiConfigured(),
    });
  } catch (error) {
    return handleError(error);
  }
}
