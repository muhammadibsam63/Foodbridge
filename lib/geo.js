import { AREA_MAP } from './constants.js';

export function haversineKm(a, b) {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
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

export function coordsForDonation(donation) {
  if (!donation) return null;
  if (typeof donation.lat === 'number' && typeof donation.lng === 'number') {
    return { lat: donation.lat, lng: donation.lng };
  }
  return areaCoords(donation.pickupArea);
}

export function coordsForOrganization(org) {
  if (!org) return null;
  if (typeof org.lat === 'number' && typeof org.lng === 'number') {
    return { lat: org.lat, lng: org.lng };
  }
  return areaCoords(org.area);
}

export function formatDistance(km) {
  if (km == null) return 'Distance unknown';
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}
