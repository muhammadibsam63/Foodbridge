import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonationRequest from '@/models/DonationRequest';
import { requireUser, ok, handleError, checkRate } from '@/lib/api';
import { CATEGORY_VALUES, AREA_NAMES, categoryLabel } from '@/lib/constants';
import { computeDemandForecast, demandMethodNote } from '@/lib/demandPrediction';
import { narrateDemandForecast } from '@/services/aiService';

export const dynamic = 'force-dynamic';

// Demand prediction per area + category from recorded weekly requests and
// donations. Deterministic statistics (lib/demandPrediction.js), always
// labelled an estimate with confidence. AI narration is opt-in (?narrate=1)
// and only restates the computed estimates.
const TZ = 'Asia/Karachi';

// Monday 00:00 Asia/Karachi (UTC+5, no DST) as a UTC instant, `weeksAgo` back.
function karachiWeekStart(weeksAgo) {
  const nowPkt = new Date(Date.now() + 5 * 3600000);
  const day = nowPkt.getUTCDay(); // 0 Sun .. 6 Sat, in PKT wall time
  const sinceMonday = (day + 6) % 7;
  const mondayPktMidnightAsUtc = Date.UTC(
    nowPkt.getUTCFullYear(),
    nowPkt.getUTCMonth(),
    nowPkt.getUTCDate() - sinceMonday - weeksAgo * 7
  );
  return new Date(mondayPktMidnightAsUtc - 5 * 3600000);
}

export async function GET(req) {
  const auth = await requireUser(['admin', 'welfare']);
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'ai-demand', { limit: 60, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const { searchParams } = new URL(req.url);
    const weeks = Math.min(26, Math.max(2, parseInt(searchParams.get('weeks') || '8', 10) || 8));
    const horizonWeeks = Math.min(4, Math.max(1, parseInt(searchParams.get('horizonWeeks') || '1', 10) || 1));
    const areaFilter = AREA_NAMES.includes(searchParams.get('area')) ? searchParams.get('area') : null;
    const categoryFilter = CATEGORY_VALUES.includes(searchParams.get('category')) ? searchParams.get('category') : null;
    const narrate = searchParams.get('narrate') === '1';

    const periodStarts = Array.from({ length: weeks }, (_, i) => karachiWeekStart(weeks - 1 - i));
    const since = periodStarts[0];

    await connectDB();
    const weekTrunc = { $dateTrunc: { date: '$createdAt', unit: 'week', startOfWeek: 'monday', timezone: TZ } };

    const [donationRows, requestRows] = await Promise.all([
      Donation.aggregate([
        {
          $match: {
            createdAt: { $gte: since },
            status: { $ne: 'draft' },
            ...(areaFilter ? { pickupArea: areaFilter } : {}),
            ...(categoryFilter ? { category: categoryFilter } : {}),
          },
        },
        {
          $group: {
            _id: { area: '$pickupArea', category: '$category', periodStart: weekTrunc },
            donations: { $sum: 1 },
            donatedQuantity: { $sum: '$quantity' },
          },
        },
      ]),
      DonationRequest.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $lookup: {
            from: 'donations',
            localField: 'donation',
            foreignField: '_id',
            as: 'donationDoc',
            pipeline: [{ $project: { pickupArea: 1, category: 1 } }],
          },
        },
        { $unwind: '$donationDoc' },
        {
          $match: {
            ...(areaFilter ? { 'donationDoc.pickupArea': areaFilter } : {}),
            ...(categoryFilter ? { 'donationDoc.category': categoryFilter } : {}),
          },
        },
        {
          $group: {
            _id: { area: '$donationDoc.pickupArea', category: '$donationDoc.category', periodStart: weekTrunc },
            requests: { $sum: 1 },
            requestedQuantity: { $sum: '$requestedQuantity' },
          },
        },
      ]),
    ]);

    // Merge donation + request buckets into one row per area/category/week.
    const merged = new Map();
    const keyOf = (id) => `${id.area}||${id.category}||${new Date(id.periodStart).toISOString()}`;
    for (const row of donationRows) {
      merged.set(keyOf(row._id), {
        area: row._id.area,
        category: row._id.category,
        periodStart: row._id.periodStart,
        donations: row.donations,
        donatedQuantity: row.donatedQuantity,
        requests: 0,
        requestedQuantity: 0,
      });
    }
    for (const row of requestRows) {
      const key = keyOf(row._id);
      const existing = merged.get(key) || {
        area: row._id.area,
        category: row._id.category,
        periodStart: row._id.periodStart,
        donations: 0,
        donatedQuantity: 0,
        requests: 0,
        requestedQuantity: 0,
      };
      existing.requests += row.requests;
      existing.requestedQuantity += row.requestedQuantity;
      merged.set(key, existing);
    }

    const estimates = computeDemandForecast([...merged.values()], {
      periodStarts,
      horizonWeeks,
    }).map((e) => ({ ...e, categoryLabel: categoryLabel(e.category) }));

    let narration = null;
    if (narrate) {
      narration = await narrateDemandForecast(estimates, { actor: auth.user, req });
    }

    return ok({
      estimates,
      isEstimate: true,
      weeks,
      horizonWeeks,
      filters: { area: areaFilter, category: categoryFilter },
      method: demandMethodNote(weeks),
      disclaimer:
        'Planning estimate from recorded history only. It is not a guarantee of future requests or donations.',
      mode: narration?.mode || 'basic',
      aiUsed: narration?.aiUsed || false,
      label: narration?.label || 'Basic mode (deterministic estimate)',
      narrative: narration?.narrative || null,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return handleError(error);
  }
}
