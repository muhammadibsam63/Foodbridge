import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import { requireUser, ok, fail, handleError } from '@/lib/api';
import { matchOrganizationsForDonation } from '@/services/matchingService';
import { explainMatches } from '@/services/aiService';
import { isAiConfigured } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

// Deterministic organization recommendations for a donation.
// The AI (OpenRouter or Gemini) only adds an explanation when ?explain=1 and a key is configured.
export async function GET(req, { params }) {
  const auth = await requireUser(['donor', 'admin']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Donation not found.', 404);

    await connectDB();
    const donation = await Donation.findById(id).lean();
    if (!donation) return fail('Donation not found.', 404);
    if (auth.user.role !== 'admin' && String(donation.donor) !== auth.user.id) return fail('Donation not found.', 404);

    const matches = await matchOrganizationsForDonation(donation, { limit: 5 });
    const { searchParams } = new URL(req.url);

    let explanation = '';
    let aiError = '';
    const wantsExplanation = searchParams.get('explain') === '1';
    if (wantsExplanation && matches.length) {
      if (!isAiConfigured()) {
        aiError = 'AI is not configured on this server. Add OPENROUTER_API_KEY to enable explanations.';
      } else {
        try {
          explanation = await explainMatches(donation, matches);
        } catch (error) {
          aiError = error.message || 'The AI explanation is not available right now.';
        }
      }
    }

    return ok({
      donation: { _id: String(donation._id), title: donation.title, pickupArea: donation.pickupArea, category: donation.category },
      matches,
      explanation,
      aiError: aiError || undefined,
      aiConfigured: isAiConfigured(),
    });
  } catch (error) {
    return handleError(error);
  }
}
