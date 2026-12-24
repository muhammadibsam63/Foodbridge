import { AREA_MAP } from './constants.js';

// Geo helpers. Privacy rule: donation locations are AREA-LEVEL only in any
// public/shared surface. `publicDonationCoords` therefore always returns the
// Karachi area centre and never a donation's stored exact lat/lng, even when
// the record has them. Exact coordinates are only used server-side for
// distance ranking between the involved parties (coordsForDonation).

export const KARACHI_CENTER = { lat: 24.8607, lng: 67.0011 };

export function isValidCoords(coords) {
  return (
    coords != null &&
    typeof coords.lat === 'number' &&
    typeof coords.lng === 'number' &&
    Number.isFinite(coords.lat) &&
    Number.isFinite(coords.lng) &&
    coords.lat >= -90 &&
    coords.lat <= 90 &&
    coords.lng >= -180 &&
    coords.lng <= 180 &&
    !(coords.lat === 0 && coords.lng === 0)
  );
}

export function sanitizeCoords(coords) {
  return isValidCoords(coords) ? { lat: coords.lat, lng: coords.lng } : null;
}

export function haversineKm(a, b) {
  if (!isValidCoords(a) || !isValidCoords(b)) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function areaCoords(name) {
  const area = AREA_MAP[name];
  return area ? { lat: area.lat, lng: area.lng } : null;
}

// Server-side ranking coordinates (exact when the donor stored them).
export function coordsForDonation(donation) {
  if (!donation) return null;
  const exact = sanitizeCoords(donation);
  if (exact) return exact;
  return areaCoords(donation.pickupArea);
}

// Public/shared map coordinates for a donation: area centre ONLY.
export function publicDonationCoords(donation) {
  if (!donation) return null;
  return areaCoords(donation.pickupArea || donation.area);
}

export function coordsForOrganization(org) {
  if (!org) return null;
  const exact = sanitizeCoords(org);
  if (exact) return exact;
  return areaCoords(org.area);
}

// Organization markers are also shown at area level by default; an org's
// street address is only shared with the donor after a request is approved.
export function publicOrganizationCoords(org) {
  if (!org) return null;
  return areaCoords(org.area);
}

export function formatDistance(km) {
  if (km == null || !Number.isFinite(km)) return 'Distance unknown';
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}

function coordsOf(item, getCoords) {
  if (typeof getCoords === 'function') return sanitizeCoords(getCoords(item));
  return sanitizeCoords(item) || areaCoords(item?.pickupArea || item?.area);
}

// Annotate items with distanceKm from `origin`, nearest first. Items without
// usable coordinates keep distanceKm=null and sort last (never fabricated).
export function sortByDistance(items = [], origin, getCoords) {
  const from = sanitizeCoords(origin);
  return items
    .map((item) => {
      const coords = coordsOf(item, getCoords);
      const km = from && coords ? haversineKm(from, coords) : null;
      return { item, coords, distanceKm: km == null ? null : Math.round(km * 10) / 10 };
    })
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
}

// Items within radiusKm of origin (annotated + sorted). radiusKm<=0/null
// means "no radius filter" and returns everything annotated.
export function filterNearby(items = [], origin, radiusKm, getCoords) {
  const annotated = sortByDistance(items, origin, getCoords);
  if (!radiusKm || radiusKm <= 0 || !sanitizeCoords(origin)) return annotated;
  return annotated.filter((row) => row.distanceKm != null && row.distanceKm <= radiusKm);
}

// Aggregate counts per Karachi area into heatmap-ish circles. Input rows:
// [{ area, count }] (extra fields ignored). Unknown areas are dropped rather
// than guessed. intensity is 0..1 relative to the busiest area.
export function aggregateAreaHeat(rows = []) {
  const byArea = new Map();
  for (const row of rows) {
    const area = row?.area || row?.pickupArea;
    const count = Number(row?.count ?? row?.donations ?? row?.requests ?? 0);
    if (!area || !AREA_MAP[area] || !Number.isFinite(count) || count <= 0) continue;
    byArea.set(area, (byArea.get(area) || 0) + count);
  }
  const max = Math.max(0, ...byArea.values());
  return [...byArea.entries()]
    .map(([area, count]) => {
      const intensity = max ? count / max : 0;
      return {
        area,
        ...areaCoords(area),
        count,
        intensity: Math.round(intensity * 100) / 100,
        // Circle radius grows with intensity; purely visual, not a boundary.
        radiusMeters: Math.round(700 + intensity * 2300),
        label: `${area}: ${count} recorded item${count === 1 ? '' : 's'} (area aggregate)`,
      };
    })
    .sort((a, b) => b.count - a.count);
}

// Validated pickup -> destination pair for a route polyline, or null when
// either end is missing. Callers must pass area-level coords for donations.
export function routeEndpoints(from, to) {
  const start = sanitizeCoords(from);
  const end = sanitizeCoords(to);
  if (!start || !end) return null;
  return { from: start, to: end, distanceKm: Math.round(haversineKm(start, end) * 10) / 10 };
}

export function boundsForPoints(points = []) {
  const valid = points.map(sanitizeCoords).filter(Boolean);
  if (!valid.length) return null;
  return valid.map((p) => [p.lat, p.lng]);
}
