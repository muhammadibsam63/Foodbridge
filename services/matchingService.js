import WelfareOrganization from '../models/WelfareOrganization.js';
import DonationRequest from '../models/DonationRequest.js';
import { categoryLabel, STORAGE_MAP } from '../lib/constants.js';
import { coordsForDonation, coordsForOrganization, haversineKm, formatDistance } from '../lib/geo.js';

export async function completedPickupsByOrg(orgUserIds) {
  if (!orgUserIds.length) return new Map();
  const rows = await DonationRequest.aggregate([
    { $match: { organization: { $in: orgUserIds }, status: 'completed' } },
    { $group: { _id: '$organization', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
}

// Deterministic ranking of approved organizations for a donation.
// Distance, capacity, food-type experience and pickup history decide the order.
export async function matchOrganizationsForDonation(donation, { limit = 5 } = {}) {
  const orgs = await WelfareOrganization.find({ verificationStatus: 'approved' }).populate('user', 'name email status').lean();
  const active = orgs.filter((o) => o.user && o.user.status === 'active');
  const counts = await completedPickupsByOrg(active.map((o) => o.user._id));
  const dCoords = coordsForDonation(donation);

  const ranked = active.map((org) => {
    const oCoords = coordsForOrganization(org);
    const distanceKm = haversineKm(dCoords, oCoords);
    const proximity = distanceKm == null ? 10 : Math.max(0, 45 - distanceKm * 1.5);
    const capacityFit = Math.min(1, org.capacityPerDay / Math.max(1, donation.quantity)) * 20;
    const categoryMatch = (org.foodTypes || []).includes(donation.category);
    const categoryScore = categoryMatch ? 20 : 4;
    const completed = counts.get(String(org.user._id)) || 0;
    const reliability = Math.min(15, completed * 3);
    const score = Math.round(Math.max(0, Math.min(100, proximity + capacityFit + categoryScore + reliability)));

    const reasons = [];
    reasons.push(distanceKm == null ? `Based in ${org.area}` : `${formatDistance(distanceKm)} from the pickup area`);
    if (categoryMatch) reasons.push(`Experienced with ${categoryLabel(donation.category).toLowerCase()}`);
    reasons.push(`Daily capacity of ${org.capacityPerDay} meals`);
    reasons.push(completed > 0 ? `${completed} completed pickup${completed === 1 ? '' : 's'}` : 'New on FoodBridge');

    return {
      organizationId: String(org._id),
      userId: String(org.user._id),
      orgName: org.orgName,
      area: org.area,
      distanceKm: distanceKm == null ? null : Math.round(distanceKm * 10) / 10,
      capacityPerDay: org.capacityPerDay,
      foodTypes: org.foodTypes,
      completedPickups: completed,
      score,
      reasons,
    };
  });

  ranked.sort((a, b) => b.score - a.score || (a.distanceKm ?? 999) - (b.distanceKm ?? 999) || a.orgName.localeCompare(b.orgName));
  return ranked.slice(0, limit);
}

// Deterministic ranking of available donations for an organization.
export function rankDonationsForOrganization(org, donations, { limit = 6 } = {}) {
  const oCoords = coordsForOrganization(org);
  const now = Date.now();
  const ranked = donations.map((d) => {
    const distanceKm = haversineKm(oCoords, coordsForDonation(d));
    const proximity = distanceKm == null ? 10 : Math.max(0, 40 - distanceKm * 1.5);
    const hoursLeft = Math.max(0, (new Date(d.pickupWindowEnd).getTime() - now) / 3600000);
    const urgency = hoursLeft <= 6 ? 25 : hoursLeft <= 24 ? 15 : 5;
    const categoryMatch = (org.foodTypes || []).includes(d.category);
    const preference = categoryMatch ? 20 : 5;
    const capacityFit = d.quantity <= org.capacityPerDay * 2 ? 15 : 5;
    const score = Math.round(Math.min(100, proximity + urgency + preference + capacityFit));
    const reasons = [];
    if (distanceKm != null) reasons.push(formatDistance(distanceKm));
    if (hoursLeft <= 6) reasons.push('Pickup window closes soon');
    if (categoryMatch) reasons.push(`You handle ${categoryLabel(d.category).toLowerCase()}`);
    return { donation: d, score, distanceKm: distanceKm == null ? null : Math.round(distanceKm * 10) / 10, reasons };
  });
  ranked.sort((a, b) => b.score - a.score || new Date(a.donation.pickupWindowEnd) - new Date(b.donation.pickupWindowEnd));
  return ranked.slice(0, limit);
}

export function storageLabel(value) {
  return STORAGE_MAP[value] || value;
}
