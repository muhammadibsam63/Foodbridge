import { connectDB } from '@/lib/mongodb';
import WelfareOrganization from '@/models/WelfareOrganization';
import Donation from '@/models/Donation';
import { requireUser, ok, fail, handleError } from '@/lib/api';
import { expireStaleDonations } from '@/lib/lifecycle';
import { rankDonationsForOrganization } from '@/services/matchingService';
import { publicDonation } from '@/lib/shapes';

export const dynamic = 'force-dynamic';

// Deterministic recommendations of live donations for the signed-in organization.
export async function GET(req) {
  const auth = await requireUser(['welfare']);
  if (auth.response) return auth.response;

  try {
    await connectDB();
    await expireStaleDonations();

    const org = await WelfareOrganization.findOne({ user: auth.user.id }).lean();
    if (!org) return fail('Organization profile not found.', 404);
    if (org.verificationStatus !== 'approved') {
      return ok({ recommendations: [], eligible: false, message: 'Recommendations appear after an admin verifies your organization.' });
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(12, Math.max(1, parseInt(searchParams.get('limit') || '6', 10) || 6));

    const live = await Donation.find({ status: 'available', pickupWindowEnd: { $gt: new Date() } }).limit(150).lean();
    const ranked = rankDonationsForOrganization(org, live, { limit });

    return ok({
      eligible: true,
      organizationArea: org.area,
      recommendations: ranked.map((r) => ({
        donation: publicDonation(r.donation),
        score: r.score,
        distanceKm: r.distanceKm,
        reasons: r.reasons,
      })),
    });
  } catch (error) {
    return handleError(error);
  }
}
