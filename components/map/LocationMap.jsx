'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

// Lightweight Leaflet + OpenStreetMap map (no API key needed).
// markers: [{ lat, lng, label, type: 'donation' | 'org' }]

// Inline SVG glyphs (heart for organizations, box for donations) so the
// Leaflet divIcon matches the Font Awesome icon language of the app.
const GLYPHS = {
  org: '<svg width="16" height="16" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d="M47.6 300.4L228.3 469.1c7.5 7 17.4 10.9 27.7 10.9s20.2-3.9 27.7-10.9L464.4 300.4c30.4-28.3 47.6-68 47.6-109.5v-5.8c0-69.9-50-129.5-119.2-141C347 36.5 300.6 51.4 268 84L256 96 244 84c-32.6-32.6-79-47.5-124.8-39.9C50 55.6 0 115.2 0 185.1v5.8c0 41.5 17.2 81.2 47.6 109.5z"/></svg>',
  donation:
    '<svg width="16" height="16" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d="M48 80C21.5 80 0 101.5 0 128V416c0 26.5 21.5 48 48 48H464c26.5 0 48-21.5 48-48V128c0-26.5-21.5-48-48-48H48zM208 160c0-13.3 10.7-24 24-24h48c13.3 0 24 10.7 24 24s-10.7 24-24 24H232c-13.3 0-24-10.7-24-24zm-40 88c0-13.3 10.7-24 24-24H320c13.3 0 24 10.7 24 24s-10.7 24-24 24H192c-13.3 0-24-10.7-24-24z"/></svg>',
};

export default function LocationMap({ markers = [], center, zoom = 12, height = 280, radiusKm = 0, className = '' }) {
  const containerRef = useRef(null);
  const markerKey = JSON.stringify(markers);

  useEffect(() => {
    let cancelled = false;
    let map = null;

    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;

      const fallbackCenter = { lat: 24.8607, lng: 67.0011 };
      const first = markers.find((m) => m.lat != null && m.lng != null);
      const c = center || (first ? { lat: first.lat, lng: first.lng } : fallbackCenter);

      map = L.map(containerRef.current, {
        center: [c.lat, c.lng],
        zoom,
        scrollWheelZoom: false,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      const valid = [];
      markers.forEach((m) => {
        if (m.lat == null || m.lng == null) return;
        valid.push([m.lat, m.lng]);
        const icon = L.divIcon({
          className: '',
          html: `<div class="fb-map-marker" aria-hidden="true">${m.type === 'org' ? GLYPHS.org : GLYPHS.donation}</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
          popupAnchor: [0, -18],
        });
        const marker = L.marker([m.lat, m.lng], { icon }).addTo(map);
        if (m.label) marker.bindPopup(m.label);
        if (radiusKm) {
          L.circle([m.lat, m.lng], {
            radius: radiusKm * 1000,
            color: '#12865A',
            weight: 1.5,
            fillColor: '#20A66A',
            fillOpacity: 0.08,
          }).addTo(map);
        }
      });

      if (valid.length > 1) {
        map.fitBounds(valid, { padding: [36, 36], maxZoom: 13 });
      }
    })();

    return () => {
      cancelled = true;
      if (map) {
        map.remove();
        map = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markerKey, center?.lat, center?.lng, zoom, radiusKm, height]);

  return (
    <div
      ref={containerRef}
      className={`fb-map w-full overflow-hidden rounded-2xl border border-line ${className}`}
      style={{ height }}
      role="img"
      aria-label="Map showing the approximate pickup area in Karachi"
    />
  );
}
