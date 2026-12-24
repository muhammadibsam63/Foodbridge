'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { KARACHI_CENTER, sanitizeCoords } from '@/lib/geo';

// Leaflet + OpenStreetMap map (no API key). Loaded client-side only: Leaflet
// is dynamically imported inside the effect, and DynamicLocationMap wraps
// this with next/dynamic ssr:false for server components.
//
// Privacy: callers pass AREA-LEVEL coordinates for donations (see
// publicDonationCoords in lib/geo.js) — this component never receives or
// reveals an exact donor address. Popup labels are HTML-escaped here.
//
// Props:
//   markers: [{ lat, lng, label, type: 'donation'|'org'|'pickup'|'destination'|'volunteer' }]
//   route:   { from: {lat,lng}, to: {lat,lng}, label }  pickup -> destination polyline
//   heatAreas: [{ lat, lng, count, intensity, radiusMeters, label }] aggregate circles
//   center, zoom, height, radiusKm (circle around each marker), className
//   privacyNote: string shown under the map (default area-level note when a
//                donation/pickup marker or route is present; pass '' to hide)

const GLYPHS = {
  org: '<svg width="16" height="16" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d="M47.6 300.4L228.3 469.1c7.5 7 17.4 10.9 27.7 10.9s20.2-3.9 27.7-10.9L464.4 300.4c30.4-28.3 47.6-68 47.6-109.5v-5.8c0-69.9-50-129.5-119.2-141C347 36.5 300.6 51.4 268 84L256 96 244 84c-32.6-32.6-79-47.5-124.8-39.9C50 55.6 0 115.2 0 185.1v5.8c0 41.5 17.2 81.2 47.6 109.5z"/></svg>',
  donation:
    '<svg width="16" height="16" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d="M48 80C21.5 80 0 101.5 0 128V416c0 26.5 21.5 48 48 48H464c26.5 0 48-21.5 48-48V128c0-26.5-21.5-48-48-48H48zM208 160c0-13.3 10.7-24 24-24h48c13.3 0 24 10.7 24 24s-10.7 24-24 24H232c-13.3 0-24-10.7-24-24zm-40 88c0-13.3 10.7-24 24-24H320c13.3 0 24 10.7 24 24s-10.7 24-24 24H192c-13.3 0-24-10.7-24-24z"/></svg>',
  pickup:
    '<svg width="15" height="15" viewBox="0 0 384 512" fill="currentColor" aria-hidden="true"><path d="M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128 64 64 0 1 1 0-128z"/></svg>',
  destination:
    '<svg width="15" height="15" viewBox="0 0 448 512" fill="currentColor" aria-hidden="true"><path d="M436 0H12C5.4 0 0 5.4 0 12v488c0 6.6 5.4 12 12 12h60c6.6 0 12-5.4 12-12V384h240l28 36h96c10.1 0 17.9-8.2 17.9-18.3l-6-96c-.4-6.4-4-12.2-9.6-15.5L384 252l66.3-37.8c5.6-3.3 9.2-9.1 9.6-15.5l6-96C466.9 91.8 459.1 84 449 84H84V12c0-6.6-5.4-12-12-12z" transform="scale(0.92)"/></svg>',
  volunteer:
    '<svg width="15" height="15" viewBox="0 0 640 512" fill="currentColor" aria-hidden="true"><path d="M96 224c35.3 0 64-28.7 64-64s-28.7-64-64-64-64 28.7-64 64 28.7 64 64 64zm448 0c35.3 0 64-28.7 64-64s-28.7-64-64-64-64 28.7-64 64 28.7 64 64 64zM128 288c-52.9 0-96 43.1-96 96v48c0 13.3 10.7 24 24 24h144c13.3 0 24-10.7 24-24v-48c0-52.9-43.1-96-96-96zm384 0c-52.9 0-96 43.1-96 96v48c0 13.3 10.7 24 24 24h144c13.3 0 24-10.7 24-24v-48c0-52.9-43.1-96-96-96zM320 128c53 0 96-43 96-96S373-64 320-64s-96 43-96 96 43 96 96 96zm0 64c-79.5 0-144 64.5-144 144v72c0 13.3 10.7 24 24 24h240c13.3 0 24-10.7 24-24v-72c0-79.5-64.5-144-144-144z" transform="translate(0 64) scale(0.9)"/></svg>',
};

const MARKER_STYLE = {
  donation: 'background:#477A60',
  org: 'background:#9E8351',
  pickup: 'background:#C69B55',
  destination: 'background:#22231F',
  volunteer: 'background:#71947B',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function LocationMap({
  markers = [],
  route = null,
  heatAreas = [],
  center,
  zoom = 12,
  height = 280,
  radiusKm = 0,
  className = '',
  privacyNote,
  ariaLabel = 'Map showing the approximate pickup area in Karachi',
}) {
  const containerRef = useRef(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error | empty
  const [attempt, setAttempt] = useState(0);

  const validMarkers = markers
    .map((m) => ({ ...m, coords: sanitizeCoords(m) }))
    .filter((m) => m.coords);
  const routeFrom = sanitizeCoords(route?.from);
  const routeTo = sanitizeCoords(route?.to);
  const hasRoute = Boolean(routeFrom && routeTo);
  const validHeat = heatAreas
    .map((h) => ({ ...h, coords: sanitizeCoords(h) }))
    .filter((h) => h.coords);
  const hasContent = validMarkers.length > 0 || hasRoute || validHeat.length > 0;

  const contentKey = JSON.stringify({ markers, route, heatAreas, center, zoom, radiusKm });

  useEffect(() => {
    if (!hasContent) {
      setStatus('empty');
      return undefined;
    }
    let cancelled = false;
    let map = null;
    setStatus('loading');

    (async () => {
      try {
        const L = (await import('leaflet')).default;
        if (cancelled || !containerRef.current) return;

        const parsed = JSON.parse(contentKey);
        const points = [];
        const first =
          validMarkers[0]?.coords || (hasRoute ? routeFrom : null) || validHeat[0]?.coords || KARACHI_CENTER;
        const c = sanitizeCoords(parsed.center) || first;

        map = L.map(containerRef.current, {
          center: [c.lat, c.lng],
          zoom: parsed.zoom,
          scrollWheelZoom: false,
          attributionControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        // Heatmap-ish aggregate circles under the markers.
        validHeat.forEach((h) => {
          points.push([h.coords.lat, h.coords.lng]);
          const intensity = Math.max(0, Math.min(1, Number(h.intensity) || 0));
          const circle = L.circle([h.coords.lat, h.coords.lng], {
            radius: Number(h.radiusMeters) || 1200,
            color: '#9E8351',
            weight: 1,
            fillColor: intensity > 0.66 ? '#C36F65' : intensity > 0.33 ? '#C69B55' : '#71947B',
            fillOpacity: 0.16 + intensity * 0.22,
          }).addTo(map);
          if (h.label) circle.bindPopup(escapeHtml(h.label));
        });

        // Pickup -> destination route polyline (straight-line guide, not
        // turn-by-turn directions; labelled as such in the popup).
        if (hasRoute) {
          points.push([routeFrom.lat, routeFrom.lng], [routeTo.lat, routeTo.lng]);
          const line = L.polyline(
            [
              [routeFrom.lat, routeFrom.lng],
              [routeTo.lat, routeTo.lng],
            ],
            { color: '#C8A96B', weight: 4, opacity: 0.85, dashArray: '2 8', lineCap: 'round' }
          ).addTo(map);
          line.bindPopup(escapeHtml(route?.label || 'Pickup to destination (straight-line guide, not road directions)'));
        }

        validMarkers.forEach((m) => {
          points.push([m.coords.lat, m.coords.lng]);
          const type = GLYPHS[m.type] ? m.type : 'donation';
          const icon = L.divIcon({
            className: '',
            html:
              `<div aria-hidden="true" style="display:flex;align-items:center;justify-content:center;` +
              `width:36px;height:36px;border-radius:999px;color:#F4F0E7;border:2px solid #C8A96B;` +
              `box-shadow:0 8px 18px rgba(0,0,0,.55);${MARKER_STYLE[type]}">${GLYPHS[type]}</div>`,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
            popupAnchor: [0, -20],
          });
          const marker = L.marker([m.coords.lat, m.coords.lng], { icon, keyboard: true }).addTo(map);
          if (m.label) marker.bindPopup(escapeHtml(m.label));
          if (parsed.radiusKm) {
            L.circle([m.coords.lat, m.coords.lng], {
              radius: parsed.radiusKm * 1000,
              color: '#C8A96B',
              weight: 1.5,
              fillColor: '#C8A96B',
              fillOpacity: 0.08,
            }).addTo(map);
          }
        });

        if (points.length > 1) {
          map.fitBounds(points, { padding: [40, 40], maxZoom: 13 });
        }
        if (!cancelled) setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      if (map) {
        map.remove();
        map = null;
      }
    };
    // contentKey captures every visual input; validMarkers etc. derive from it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentKey, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const showPrivacyNote =
    privacyNote !== '' &&
    (privacyNote ||
      validMarkers.some((m) => m.type === 'donation' || m.type === 'pickup' || !m.type) ||
      hasRoute);

  if (status === 'empty') {
    return (
      <div
        className={`flex items-center justify-center rounded-2xl border border-dashed border-line bg-soft px-6 text-center text-sm text-muted ${className}`}
        style={{ height }}
        role="status"
      >
        Map preview is not available for this area yet.
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="relative">
        <div
          ref={containerRef}
          className="fb-map w-full overflow-hidden rounded-2xl border border-line"
          style={{ height }}
          role="img"
          aria-label={ariaLabel}
        />
        {status === 'loading' ? (
          <div
            className="absolute inset-0 flex items-center justify-center rounded-2xl bg-soft/80 text-sm font-medium text-muted"
            role="status"
            aria-live="polite"
          >
            Loading map…
          </div>
        ) : null}
        {status === 'error' ? (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-soft px-6 text-center"
            role="alert"
          >
            <p className="text-sm text-muted">The map could not be loaded. Check your connection and try again.</p>
            <button
              type="button"
              onClick={retry}
              className="min-h-[44px] rounded-full bg-gold px-4 py-2 text-sm font-semibold text-obsidian transition hover:bg-gold-soft"
            >
              Retry map
            </button>
          </div>
        ) : null}
      </div>
      {showPrivacyNote ? (
        <p className="mt-2 text-xs text-muted">
          {privacyNote || 'Markers show the approximate area only, not an exact address. The exact pickup address is shared after a request is approved.'}
        </p>
      ) : null}
    </div>
  );
}
