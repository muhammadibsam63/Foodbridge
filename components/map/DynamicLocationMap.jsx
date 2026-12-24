'use client';

import dynamic from 'next/dynamic';

// ssr:false wrapper for server components (Leaflet needs `window`).
// Usage: import DynamicLocationMap from '@/components/map/DynamicLocationMap';
// All LocationMap props pass through.
const LocationMap = dynamic(() => import('./LocationMap'), {
  ssr: false,
  loading: () => (
    <div
      className="flex items-center justify-center rounded-2xl border border-line bg-soft text-sm font-medium text-muted"
      style={{ height: 280 }}
      role="status"
    >
      Loading map…
    </div>
  ),
});

export default function DynamicLocationMap(props) {
  return <LocationMap {...props} />;
}
