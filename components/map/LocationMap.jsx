'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

// Lightweight Leaflet + OpenStreetMap map (no API key needed).
// markers: [{ lat, lng, label, type: 'donation' | 'org' }]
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
          html: `<div class="fb-map-marker" aria-hidden="true">${m.type === 'org' ? '♥' : '♻'}</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
          popupAnchor: [0, -18],
        });
        const marker = L.marker([m.lat, m.lng], { icon }).addTo(map);
        if (m.label) marker.bindPopup(m.label);
        if (radiusKm) {
          L.circle([m.lat, m.lng], {
            radius: radiusKm * 1000,
            color: '#138A52',
            weight: 1.5,
            fillColor: '#138A52',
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
