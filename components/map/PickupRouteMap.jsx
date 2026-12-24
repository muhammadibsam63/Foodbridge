'use client';

import LocationMap from './LocationMap';
import { routeEndpoints, formatDistance } from '@/lib/geo';

// Pickup -> destination route map. Pass AREA-LEVEL pickup coordinates
// (publicDonationCoords) unless the viewer is a party to an approved request
// who already has the exact address. Renders an honest empty state when
// either end is unknown — never invents a route.
export default function PickupRouteMap({
  pickup,
  pickupLabel = 'Pickup area (approximate)',
  destination,
  destinationLabel = 'Destination organization area',
  height = 300,
  className = '',
}) {
  const route = routeEndpoints(pickup, destination);
  if (!route) {
    return (
      <div
        className={`flex items-center justify-center rounded-2xl border border-dashed border-line bg-soft px-6 text-center text-sm text-muted ${className}`}
        style={{ height }}
        role="status"
      >
        Route preview needs both a pickup area and a destination area.
      </div>
    );
  }
  return (
    <div className={className}>
      <LocationMap
        markers={[
          { ...route.from, label: pickupLabel, type: 'pickup' },
          { ...route.to, label: destinationLabel, type: 'destination' },
        ]}
        route={{
          from: route.from,
          to: route.to,
          label: `Pickup to destination: about ${formatDistance(route.distanceKm).replace(' away', '')} straight-line (not road directions)`,
        }}
        height={height}
        ariaLabel="Map showing the pickup area, destination area, and straight-line route guide"
      />
      <p className="mt-2 text-xs text-muted">
        Straight-line guide only (about {formatDistance(route.distanceKm).replace(' away', '')}); use your maps app
        for road directions.
      </p>
    </div>
  );
}
