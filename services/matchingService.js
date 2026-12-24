import WelfareOrganization from '../models/WelfareOrganization.js';
import DonationRequest from '../models/DonationRequest.js';
import { categoryLabel, STORAGE_MAP } from '../lib/constants.js';
import { coordsForDonation, coordsForOrganization, haversineKm, formatDistance } from '../lib/geo.js';

// Smart matching: deterministic, explainable scoring. The ranking is decided
// here (category, quantity vs capacity, area/distance, expiry urgency,
// reliability) and every score ships with a breakdown + human reasons. An AI
// model may narrate the result (services/aiService.js explainMatches) but
// never re-ranks it. Pure scorers are exported for unit tests.

export const MATCH_WEIGHTS = { proximity: 30, category: 25, capacity: 20, expiry: 15, reliability: 10 };

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const round1 = (v) => Math.round(v * 10) / 10;

function hoursUntil(date, now) {
  const t = new Date(date).getTime();
  if (!Number.isFinite(t)) return null;
  return (t - now) / 3600000;
}

// Expiry fit: an urgent donation suits a nearby org that can collect fast;
// an already-closed pickup window scores zero here and is flagged ineligible.
function expiryScore(hoursLeft, distanceKm) {
  if (hoursLeft == null) return { score: 7, reason: 'Pickup window not specified' };
  if (hoursLeft <= 0) return { score: 0, reason: 'Pickup window has already closed' };
  if (hoursLeft <= 3) {
    return distanceKm != null && distanceKm <= 8
      ? { score: 15, reason: 'Urgent pickup window and organization is nearby' }
      : { score: 6, reason: 'Urgent pickup window; collection speed matters' };
  }
  if (hoursLeft <= 12) return { score: 12, reason: 'Pickup window closes within 12 hours' };
  if (hoursLeft <= 48) return { score: 10, reason: 'Comfortable pickup window' };
  return { score: 8, reason: 'Long pickup window' };
}

function capacityScore(donation, org) {
  const capacity = Number(org?.capacityPerDay) || 0;
  const quantity = Number(donation?.quantityRemaining ?? donation?.quantity) || 0;
  if (!capacity || !quantity) return { score: 8, reason: 'Capacity or quantity not specified' };
  // capacityPerDay is meals/day; only servings compare directly. Other units
  // get a neutral score and an honest "confirm" reason instead of fake math.
  if (donation.quantityUnit && donation.quantityUnit !== 'servings') {
    return {
      score: 12,
      reason: `Daily capacity ${capacity} meals; confirm fit for ${quantity} ${donation.quantityUnit}`,
    };
  }
  const ratio = quantity / capacity;
  if (ratio <= 0.5) return { score: 20, reason: `Quantity fits easily within daily capacity of ${capacity} meals` };
  if (ratio <= 1) return { score: 17, reason: `Quantity fits within daily capacity of ${capacity} meals` };
  if (ratio <= 2) return { score: 11, reason: `Quantity is above one day of capacity (${capacity} meals); partial pickup may help` };
  return { score: 5, reason: `Quantity far exceeds daily capacity of ${capacity} meals` };
}

function proximityScore(donation, org, distanceKm) {
  const sameArea = donation?.pickupArea && org?.area && donation.pickupArea === org.area;
  if (distanceKm == null) {
    return { score: sameArea ? 22 : 10, reason: sameArea ? `Same area (${org.area})` : `Based in ${org?.area || 'Karachi'}` };
  }
  const base = clamp(MATCH_WEIGHTS.proximity - distanceKm * 1.4, 0, MATCH_WEIGHTS.proximity);
  return {
    score: round1(sameArea ? Math.min(MATCH_WEIGHTS.proximity, base + 3) : base),
    reason: sameArea ? `Same area (${org.area}), ${formatDistance(distanceKm)}` : formatDistance(distanceKm),
  };
}

// Pure: score one organization for one donation.
// org: { area, lat, lng, capacityPerDay, foodTypes } donation: Donation-like.
export function scoreOrganizationForDonation(donation, org, { completedPickups = 0, now = Date.now() } = {}) {
  const distanceKmRaw = haversineKm(coordsForDonation(donation), coordsForOrganization(org));
  const distanceKm = distanceKmRaw == null ? null : round1(distanceKmRaw);
  const hoursLeft = hoursUntil(donation?.pickupWindowEnd, now);
  const categoryMatch = (org?.foodTypes || []).includes(donation?.category);

  const proximity = proximityScore(donation, org, distanceKm);
  const category = categoryMatch
    ? { score: MATCH_WEIGHTS.category, reason: `Experienced with ${categoryLabel(donation.category).toLowerCase()}` }
    : { score: 6, reason: `Does not list ${categoryLabel(donation?.category).toLowerCase()} as a usual food type` };
  const capacity = capacityScore(donation, org);
  const expiry = expiryScore(hoursLeft, distanceKm);
  const reliability = {
    score: Math.min(MATCH_WEIGHTS.reliability, completedPickups * 2),
    reason:
      completedPickups > 0
        ? `${completedPickups} completed pickup${completedPickups === 1 ? '' : 's'} on FoodBridge`
        : 'New on FoodBridge',
  };

  const breakdown = {
    proximity: proximity.score,
    category: category.score,
    capacity: capacity.score,
    expiry: expiry.score,
    reliability: reliability.score,
  };
  const score = Math.round(clamp(Object.values(breakdown).reduce((s, v) => s + v, 0), 0, 100));
  return {
    score,
    breakdown,
    weights: { ...MATCH_WEIGHTS },
    distanceKm,
    hoursLeft: hoursLeft == null ? null : round1(hoursLeft),
    eligible: hoursLeft == null || hoursLeft > 0,
    categoryMatch,
    reasons: [proximity.reason, category.reason, capacity.reason, expiry.reason, reliability.reason],
  };
}

// Pure: score one donation for one organization (welfare recommendations).
export function scoreDonationForOrganization(org, donation, { now = Date.now() } = {}) {
  const scored = scoreOrganizationForDonation(donation, org, { completedPickups: 0, now });
  // For the org's own view, reliability is about the org itself, so rescale
  // the remaining 90 points to 100 instead of penalising every donation.
  const raw = scored.breakdown.proximity + scored.breakdown.category + scored.breakdown.capacity + scored.breakdown.expiry;
  const score = Math.round(clamp((raw / 90) * 100, 0, 100));
  const reasons = scored.reasons.slice(0, 4);
  if (scored.hoursLeft != null && scored.hoursLeft > 0 && scored.hoursLeft <= 6) {
    reasons.unshift('Pickup window closes soon');
  }
  return { ...scored, score, reasons };
}

export async function completedPickupsByOrg(orgUserIds) {
  if (!orgUserIds.length) return new Map();
  const rows = await DonationRequest.aggregate([
    { $match: { organization: { $in: orgUserIds }, status: 'completed' } },
    { $group: { _id: '$organization', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
}

// Deterministic ranking of approved organizations for a donation.
export async function matchOrganizationsForDonation(donation, { limit = 5 } = {}) {
  const orgs = await WelfareOrganization.find({ verificationStatus: 'approved' }).populate('user', 'name email status').lean();
  const active = orgs.filter((o) => o.user && o.user.status === 'active');
  const counts = await completedPickupsByOrg(active.map((o) => o.user._id));

  const ranked = active.map((org) => {
    const completed = counts.get(String(org.user._id)) || 0;
    const scored = scoreOrganizationForDonation(donation, org, { completedPickups: completed });
    return {
      organizationId: String(org._id),
      userId: String(org.user._id),
      orgName: org.orgName,
      area: org.area,
      distanceKm: scored.distanceKm,
      capacityPerDay: org.capacityPerDay,
      foodTypes: org.foodTypes,
      completedPickups: completed,
      score: scored.score,
      breakdown: scored.breakdown,
      eligible: scored.eligible,
      reasons: scored.reasons,
    };
  });

  ranked.sort((a, b) => b.score - a.score || (a.distanceKm ?? 999) - (b.distanceKm ?? 999) || a.orgName.localeCompare(b.orgName));
  return ranked.slice(0, limit);
}

// Smart-match recommendations with a plain-language summary of how the
// ranking was produced (used by /api/ai/matching).
export async function getSmartMatchRecommendations(donation, { limit = 5 } = {}) {
  const matches = await matchOrganizationsForDonation(donation, { limit });
  return {
    matches,
    method:
      'Deterministic scoring out of 100: proximity/area 30, category fit 25, quantity vs daily capacity 20, ' +
      'expiry urgency fit 15, completed-pickup reliability 10. AI narration, when enabled, only explains this ranking.',
    weights: { ...MATCH_WEIGHTS },
  };
}

// Deterministic ranking of available donations for an organization.
export function rankDonationsForOrganization(org, donations, { limit = 6 } = {}) {
  const ranked = donations.map((d) => {
    const scored = scoreDonationForOrganization(org, d);
    return {
      donation: d,
      score: scored.score,
      breakdown: scored.breakdown,
      distanceKm: scored.distanceKm,
      hoursLeft: scored.hoursLeft,
      eligible: scored.eligible,
      reasons: scored.reasons,
    };
  });
  ranked.sort((a, b) => b.score - a.score || new Date(a.donation.pickupWindowEnd) - new Date(b.donation.pickupWindowEnd));
  return ranked.slice(0, limit);
}

export function storageLabel(value) {
  return STORAGE_MAP[value] || value;
}
