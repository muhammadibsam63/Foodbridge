'use client';

import { KARACHI_AREAS } from '@/lib/constants';
import { areaCoords, filterNearby } from '@/lib/geo';

// Controlled "nearby" filter UI for donation/organization lists + maps.
// The parent owns state; `filterNearbyItems` below applies the same choice
// to data so list and map always agree. Distances use area-level coords
// unless the parent supplies exact coords via getCoords.

export const NEARBY_RADIUS_OPTIONS = [
  { value: 0, label: 'Any distance' },
  { value: 2, label: 'Within 2 km' },
  { value: 5, label: 'Within 5 km' },
  { value: 10, label: 'Within 10 km' },
  { value: 15, label: 'Within 15 km' },
  { value: 25, label: 'Within 25 km' },
];

// Returns [{ item, coords, distanceKm }] nearest-first, radius-filtered when
// an origin area is chosen. No origin => original order, distanceKm null.
export function filterNearbyItems(items = [], { area = '', radiusKm = 0 } = {}, getCoords) {
  const origin = area ? areaCoords(area) : null;
  if (!origin) return items.map((item) => ({ item, coords: null, distanceKm: null }));
  return filterNearby(items, origin, radiusKm, getCoords);
}

export default function NearbyFilter({
  area = '',
  onAreaChange,
  radiusKm = 0,
  onRadiusChange,
  resultCount = null,
  totalCount = null,
  className = '',
}) {
  const selectClass =
    'w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-medium text-ink outline-none transition focus:border-emerald focus:ring-2 focus:ring-emerald-100';
  return (
    <div className={`rounded-2xl border border-line bg-white p-4 ${className}`}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">Near area</span>
          <select
            className={selectClass}
            value={area}
            onChange={(e) => onAreaChange?.(e.target.value)}
            aria-label="Filter near Karachi area"
          >
            <option value="">All Karachi areas</option>
            {KARACHI_AREAS.map((a) => (
              <option key={a.name} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">Distance</span>
          <select
            className={selectClass}
            value={radiusKm}
            disabled={!area}
            onChange={(e) => onRadiusChange?.(Number(e.target.value))}
            aria-label="Maximum distance"
          >
            {NEARBY_RADIUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-3 text-xs text-muted" role="status">
        {area
          ? `Showing ${resultCount ?? '—'}${totalCount != null ? ` of ${totalCount}` : ''} near ${area}${
              radiusKm ? ` within ${radiusKm} km` : ''
            }, nearest first. Distances are area-level estimates.`
          : 'Choose an area to sort by distance. Distances are area-level estimates, not exact addresses.'}
      </p>
      {area ? (
        <button
          type="button"
          onClick={() => {
            onAreaChange?.('');
            onRadiusChange?.(0);
          }}
          className="mt-2 text-xs font-bold text-forest underline-offset-2 hover:underline"
        >
          Clear nearby filter
        </button>
      ) : null}
    </div>
  );
}
