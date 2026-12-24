import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import PickupVerification from '@/models/PickupVerification';
import User from '@/models/User';
import WelfareOrganization from '@/models/WelfareOrganization';
import { requireUser, ok, handleError, checkRate } from '@/lib/api';
import { evaluateFraudSignals, summarizeFraudFlags } from '@/lib/aiInsights';

export const dynamic = 'force-dynamic';

// Rule-based fraud/abuse signals for HUMAN review only (admin). These are
// deterministic thresholds over recorded data — not AI judgments, not proof
// of wrongdoing, and they trigger no automatic ban/suspension/block.
export async function GET(req) {
  const auth = await requireUser(['admin']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'ai-fraud-signals', { limit: 30, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { searchParams } = new URL(req.url);
    const windowDays = Math.min(365, Math.max(7, parseInt(searchParams.get('windowDays') || '90', 10) || 90));
    const since = new Date(Date.now() - windowDays * 86400000);

    await connectDB();
    const [donations, requests, pickups, organizations] = await Promise.all([
      Donation.find({ createdAt: { $gte: since } })
        .select('donor title category quantity quantityUnit status createdAt')
        .limit(5000)
        .lean(),
      DonationRequest.find({ createdAt: { $gte: since } })
        .select('organization donor requestedQuantity distributedCount status createdAt')
        .limit(5000)
        .lean(),
      PickupVerification.find({ createdAt: { $gte: since } })
        .select('organization donor status createdAt')
        .limit(5000)
        .lean(),
      WelfareOrganization.find({})
        .select('user orgName area capacityPerDay verificationStatus')
        .limit(2000)
        .lean(),
    ]);

    const userIds = [
      ...new Set([
        ...donations.map((d) => String(d.donor)),
        ...requests.map((r) => String(r.organization)),
        ...organizations.map((o) => String(o.user)),
      ]),
    ];
    const users = userIds.length
      ? await User.find({ _id: { $in: userIds } }).select('name role status createdAt').lean()
      : [];

    const flags = evaluateFraudSignals({ donations, requests, users, organizations, pickups });

    return ok({
      flags,
      summary: summarizeFraudFlags(flags),
      windowDays,
      scanned: {
        donations: donations.length,
        requests: requests.length,
        pickups: pickups.length,
        organizations: organizations.length,
      },
      mode: 'rules',
      aiUsed: false,
      disclaimer:
        'Rule-based signals for admin human review only. A flag is not proof of wrongdoing and no account is banned, suspended, or blocked automatically.',
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return handleError(error);
  }
}
