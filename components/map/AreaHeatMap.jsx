'use client';

import LocationMap from './LocationMap';
import { aggregateAreaHeat, KARACHI_CENTER } from '@/lib/geo';

// Heatmap-ish view of aggregate counts per Karachi area (e.g. donations or
// requests per pickupArea). Circles sit on area centres and encode recorded
// counts only — no individual addresses, no invented activity.
// rows: [{ area, count }] (or { pickupArea, donations }).
export default function AreaHeatMap({ rows = [], title = 'Activity by area', height = 340, className = '' }) {
  const heatAreas = aggregateAreaHeat(rows);
  if (!heatAreas.length) {
    return (
      <div
        className={`flex items-center justify-center rounded-2xl border border-dashed border-line bg-soft px-6 text-center text-sm text-muted ${className}`}
        style={{ height }}
        role="status"
      >
        No area activity recorded yet, so there is nothing to map.
      </div>
    );
  }
  return (
    <div className={className}>
      <LocationMap
        heatAreas={heatAreas}
        center={KARACHI_CENTER}
        zoom={11}
        height={height}
        privacyNote="Circles show recorded counts per area (area aggregate), not individual addresses."
        ariaLabel={`${title}: map of recorded counts per Karachi area`}
      />
      <ul className="mt-3 flex flex-wrap gap-2" aria-label={`${title} legend`}>
        {heatAreas.slice(0, 8).map((h) => (
          <li
            key={h.area}
            className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink"
          >
            {h.area}: {h.count}
          </li>
        ))}
      </ul>
    </div>
  );
}
