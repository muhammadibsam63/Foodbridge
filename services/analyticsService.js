import { connectDB } from '../lib/mongodb.js';
import Donation from '../models/Donation.js';
import DonationRequest from '../models/DonationRequest.js';
import User from '../models/User.js';
import WelfareOrganization from '../models/WelfareOrganization.js';
import PickupVerification from '../models/PickupVerification.js';
import { categoryLabel } from '../lib/constants.js';
import { expireStaleDonations } from '../lib/lifecycle.js';

const TZ = 'Asia/Karachi';

// Meals-served estimate (documented assumption, not a measured count):
//   1 serving = 1 meal; 1 kg of food ~= 2.5 meals; 1 litre ~= 2.5 meals
//   (roughly water density). Boxes/packs/pieces have no reliable meal
//   conversion and are excluded (factor 0) rather than guessed.
export const MEALS_PER_UNIT = { servings: 1, kg: 2.5, litres: 2.5, boxes: 0, packs: 0, pieces: 0 };
export function mealsEstimate(quantity, unit) {
  return (Number(quantity) || 0) * (MEALS_PER_UNIT[unit] ?? 0);
}
export function mealsFromByUnit(rows = []) {
  return Math.round(rows.reduce((sum, r) => sum + mealsEstimate(r.total ?? r.quantity, r.unit ?? r._id), 0));
}
// Mongo expression equivalent of mealsEstimate for aggregations.
const MEALS_EXPR = {
  $multiply: [
    '$quantity',
    {
      $switch: {
        branches: [
          { case: { $eq: ['$quantityUnit', 'servings'] }, then: 1 },
          { case: { $eq: ['$quantityUnit', 'kg'] }, then: 2.5 },
          { case: { $eq: ['$quantityUnit', 'litres'] }, then: 2.5 },
        ],
        default: 0,
      },
    },
  ],
};

function rangeMatch(from, to) {
  const match = {};
  if (from || to) {
    match.createdAt = {};
    if (from) match.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(to))) end.setUTCHours(23, 59, 59, 999);
      match.createdAt.$lte = end;
    }
  }
  return match;
}

function karachiMonthKey(date) {
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: TZ }).formatToParts(new Date(date));
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  return `${y}-${m}`;
}

function addMonths(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('en', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
}

// Public stats are read on every homepage/impact visit but change only when
// a donation completes, so cache them in-process for 60s (numbers stay
// near-live; concurrent visitors share one computation). This also drops
// the expiry sweep that used to run here — the homepage ran it twice per
// visit (page + stats), which was the main cause of the ~8s homepage.
// Expiry correctness is query-level (pickupWindowEnd filters) plus the
// throttled sweep on browse/request/pickup paths.
const PUBLIC_STATS_TTL_MS = 60 * 1000;
const publicStatsCache = (globalThis.__foodbridgePublicStats ||= { value: null, expiresAt: 0, inFlight: null });

export async function getPublicStats() {
  if (publicStatsCache.value && Date.now() < publicStatsCache.expiresAt) return publicStatsCache.value;
  if (publicStatsCache.inFlight) return publicStatsCache.inFlight;
  publicStatsCache.inFlight = computePublicStats()
    .then((stats) => {
      publicStatsCache.value = stats;
      publicStatsCache.expiresAt = Date.now() + PUBLIC_STATS_TTL_MS;
      return stats;
    })
    .finally(() => {
      publicStatsCache.inFlight = null;
    });
  return publicStatsCache.inFlight;
}

async function computePublicStats() {
  await connectDB();

  const since90 = new Date(Date.now() - 90 * 86400000);
  const [completedDonations, totalListed, activeDonorIds, approvedOrganizations, participatingOrgIds, byUnit, verifiedPickups] =
    await Promise.all([
      Donation.countDocuments({ status: 'completed' }),
      Donation.countDocuments({ status: { $ne: 'draft' } }),
      Donation.distinct('donor', {
        createdAt: { $gte: since90 },
        status: { $nin: ['draft', 'cancelled', 'rejected'] },
      }),
      WelfareOrganization.countDocuments({ verificationStatus: 'approved' }),
      DonationRequest.distinct('organization', { status: { $in: ['pending', 'approved', 'completed'] } }),
      Donation.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$quantityUnit', total: { $sum: '$quantity' }, count: { $sum: 1 } } },
      ]),
      PickupVerification.countDocuments({ status: 'used' }),
    ]);

  const distributedByUnit = byUnit.map((r) => ({
    unit: r._id,
    total: Math.round((r.total + Number.EPSILON) * 10) / 10,
    count: r.count,
  }));
  const unitTotal = (u) => distributedByUnit.find((x) => x.unit === u)?.total || 0;

  return {
    completedDonations,
    totalListed,
    activeDonors: activeDonorIds.length,
    participatingOrganizations: participatingOrgIds.length,
    approvedOrganizations,
    distributedByUnit,
    mealsDistributed: unitTotal('servings'),
    mealsServedEstimate: mealsFromByUnit(distributedByUnit),
    kgDistributed: unitTotal('kg'),
    verifiedPickups,
  };
}

export async function getMonthlyTrend({ from, to, months = 6, match: extraMatch = {} } = {}) {
  await connectDB();
  const match = { ...extraMatch, ...rangeMatch(from, to) };
  const rows = await Donation.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          month: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: TZ } },
          status: '$status',
        },
        count: { $sum: 1 },
        quantity: { $sum: '$quantity' },
      },
    },
  ]);

  const startKey = from ? karachiMonthKey(from) : addMonths(karachiMonthKey(new Date()), -(months - 1));
  const endKey = to ? karachiMonthKey(to) : karachiMonthKey(new Date());

  const buckets = new Map();
  let key = startKey;
  for (let i = 0; i < 36; i += 1) {
    if (key > endKey) break;
    buckets.set(key, {
      month: key,
      label: monthLabel(key),
      donations: 0,
      completed: 0,
      cancelled: 0,
      expired: 0,
      quantity: 0,
    });
    key = addMonths(key, 1);
  }

  for (const row of rows) {
    const b = buckets.get(row._id.month);
    if (!b) continue;
    b.donations += row.count;
    b.quantity += row.quantity;
    if (row._id.status === 'completed') b.completed += row.count;
    if (row._id.status === 'cancelled') b.cancelled += row.count;
    if (row._id.status === 'expired') b.expired += row.count;
  }
  return [...buckets.values()];
}

export async function getCategoryDistribution(match = {}) {
  await connectDB();
  const rows = await Donation.aggregate([
    { $match: { ...match, status: { $ne: 'draft' } } },
    { $group: { _id: '$category', count: { $sum: 1 }, quantity: { $sum: '$quantity' }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }, mealsEstimate: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, MEALS_EXPR, 0] } } } },
    { $sort: { count: -1 } },
  ]);
  return rows.map((r) => ({ category: r._id, label: categoryLabel(r._id), count: r.count, completed: r.completed || 0, quantity: Math.round(r.quantity * 10) / 10, mealsEstimate: Math.round(r.mealsEstimate || 0) }));
}

export async function getStatusDistribution(match = {}) {
  await connectDB();
  const rows = await Donation.aggregate([
    { $match: { ...match, status: { $ne: 'draft' } } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  return rows.map((r) => ({ status: r._id, count: r.count }));
}

export async function getAreaDistribution(match = {}, limit = 12) {
  await connectDB();
  const rows = await Donation.aggregate([
    { $match: { ...match, status: { $ne: 'draft' } } },
    {
      $group: {
        _id: '$pickupArea',
        donations: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        quantity: { $sum: '$quantity' },
        mealsEstimate: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, MEALS_EXPR, 0] } },
      },
    },
    { $sort: { donations: -1 } },
    { $limit: limit },
  ]);
  return rows.map((r) => ({ area: r._id || 'Unknown', donations: r.donations, completed: r.completed, quantity: Math.round(r.quantity * 10) / 10, mealsEstimate: Math.round(r.mealsEstimate || 0) }));
}

export async function getAdminAnalytics({ from, to, category, area } = {}) {
  await connectDB();
  await expireStaleDonations();
  const match = rangeMatch(from, to);
  if (category) match.category = category;
  if (area) match.pickupArea = area;

  const [monthly, categories, statuses, areas, topOrganizations, statusTotals, verifiedPickups] = await Promise.all([
    getMonthlyTrend({ from, to, months: 6, match: { ...(category ? { category } : {}), ...(area ? { pickupArea: area } : {}) } }),
    getCategoryDistribution(match),
    getStatusDistribution(match),
    getAreaDistribution(match),
    DonationRequest.aggregate([
      { $match: { ...match, status: { $in: ['approved', 'completed'] } } },
      {
        $group: {
          _id: '$organizationName',
          approved: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          quantity: { $sum: '$requestedQuantity' },
        },
      },
      { $sort: { completed: -1, approved: -1 } },
      { $limit: 8 },
    ]),
    Donation.aggregate([
      { $match: { ...match, status: { $ne: 'draft' } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    PickupVerification.countDocuments({ status: 'used', ...(match.createdAt ? { usedAt: match.createdAt } : {}) }),
  ]);

  const byStatus = Object.fromEntries(statusTotals.map((r) => [r._id, r.count]));
  const closed = (byStatus.completed || 0) + (byStatus.cancelled || 0) + (byStatus.expired || 0) + (byStatus.rejected || 0);
  const completionRate = closed ? Math.round(((byStatus.completed || 0) / closed) * 100) : 0;

  return {
    range: { from: from || null, to: to || null },
    filters: { category: category || null, area: area || null },
    mealsServedEstimate: categories.reduce((sum, c) => sum + (c.mealsEstimate || 0), 0),
    mealsFormula: '1 serving = 1 meal; 1 kg ~= 2.5 meals; 1 litre ~= 2.5 meals; boxes/packs/pieces excluded.',
    monthly,
    categories,
    statuses,
    areas,
    topOrganizations: topOrganizations.map((o) => ({
      name: o._id || 'Unknown organization',
      approved: o.approved,
      completed: o.completed,
      quantity: Math.round(o.quantity * 10) / 10,
    })),
    pickups: { verified: verifiedPickups, completionRate, completed: byStatus.completed || 0 },
    totals: { byStatus },
  };
}

// Deterministic facts for AI Impact Insights. The model may explain these facts but never add new numbers.
export async function getImpactFacts() {
  await connectDB();
  await expireStaleDonations();
  const now = new Date();

  const [statusRows, categoryRows, areaRows, monthly, requestRows, pendingVerifications, overdueAccepted] = await Promise.all([
    Donation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    getCategoryDistribution(),
    getAreaDistribution(),
    getMonthlyTrend({ months: 6 }),
    DonationRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    WelfareOrganization.countDocuments({ verificationStatus: 'pending' }),
    Donation.countDocuments({ status: { $in: ['accepted', 'ready_for_pickup'] }, pickupWindowEnd: { $lt: now } }),
  ]);

  const byStatus = Object.fromEntries(statusRows.map((r) => [r._id, r.count]));
  const requests = Object.fromEntries(requestRows.map((r) => [r._id, r.count]));
  const totalDonations = statusRows.reduce((sum, r) => sum + r.count, 0);
  const closed = (byStatus.completed || 0) + (byStatus.cancelled || 0) + (byStatus.expired || 0) + (byStatus.rejected || 0);

  return {
    generatedAt: now.toISOString(),
    totals: {
      totalDonations,
      byStatus,
      closedDonations: closed,
      completionRate: closed ? Math.round(((byStatus.completed || 0) / closed) * 100) : 0,
      requests,
      expiredOrCancelled: (byStatus.expired || 0) + (byStatus.cancelled || 0),
    },
    monthly: monthly.map((m) => ({ month: m.label, donations: m.donations, completed: m.completed, cancelled: m.cancelled, expired: m.expired })),
    categories: categoryRows.slice(0, 6).map((c) => ({ category: c.label, donations: c.count })),
    areas: areaRows.slice(0, 6).map((a) => ({ area: a.area, donations: a.donations, completed: a.completed })),
    operations: {
      pendingVerifications,
      overdueAcceptedNotPickedUp: overdueAccepted,
      pendingRequests: requests.pending || 0,
      approvedRequestsNotCompleted: requests.approved || 0,
    },
  };
}
