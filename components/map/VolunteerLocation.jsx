'use client';

import { useEffect, useRef, useState } from 'react';
import LocationMap from './LocationMap';

// Consent-based volunteer location. Nothing is requested from the browser
// until the volunteer explicitly turns sharing ON, and watching stops the
// moment they turn it OFF (or leave the page). The position is shown only in
// this component and passed to the optional onLocation callback — this
// component itself sends nothing to any server; the parent decides if/how a
// shared position is stored, and must keep the same consent contract.
// A location is never fabricated: no fix => an honest empty/error state.

function formatTime(date) {
  return new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Karachi',
  }).format(date);
}

export default function VolunteerLocation({ onLocation, showMap = true, className = '' }) {
  const [sharing, setSharing] = useState(false);
  const [position, setPosition] = useState(null); // { lat, lng, accuracy, updatedAt }
  const [error, setError] = useState('');
  const watchIdRef = useRef(null);
  const onLocationRef = useRef(onLocation);
  onLocationRef.current = onLocation;

  useEffect(() => {
    if (!sharing) return undefined;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Location is not available in this browser.');
      setSharing(false);
      return undefined;
    }
    setError('');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
          updatedAt: new Date(pos.timestamp || Date.now()),
        };
        setPosition(next);
        setError('');
        onLocationRef.current?.(next);
      },
      (err) => {
        setError(
          err?.code === 1
            ? 'Location permission was denied. Turn sharing off, or allow location in your browser settings to share.'
            : err?.code === 3
              ? 'Getting your location timed out. Please try again outdoors or with GPS on.'
              : 'Your location could not be determined right now.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }
    );
    return () => {
      if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    };
  }, [sharing]);

  const toggle = () => {
    if (sharing) {
      setSharing(false);
      setPosition(null);
      setError('');
      onLocationRef.current?.(null);
    } else {
      setSharing(true);
    }
  };

  return (
    <div className={`rounded-2xl border border-line bg-white p-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold text-ink">Share my live location</p>
          <p className="mt-0.5 max-w-md text-xs text-muted">
            Optional and off by default. Only while this is on does your browser share your position, so the
            organization can coordinate pickup. Turn it off any time to stop immediately.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={sharing}
          onClick={toggle}
          className={`relative h-8 w-14 shrink-0 rounded-full transition ${sharing ? 'bg-emerald' : 'bg-line'}`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${sharing ? 'left-7' : 'left-1'}`}
          />
          <span className="sr-only">{sharing ? 'Stop sharing location' : 'Start sharing location'}</span>
        </button>
      </div>

      <p className="mt-3 text-xs font-semibold text-muted" role="status" aria-live="polite">
        {!sharing
          ? 'Location sharing is off. No position is being collected.'
          : position
            ? `Sharing — last updated ${formatTime(position.updatedAt)} (Karachi time), accurate to about ${position.accuracy} m.`
            : 'Sharing is on — waiting for your device to provide a position…'}
      </p>
      {error ? (
        <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {sharing && position && showMap ? (
        <div className="mt-3">
          <LocationMap
            markers={[{ lat: position.lat, lng: position.lng, label: 'Your shared location', type: 'volunteer' }]}
            zoom={14}
            height={220}
            privacyNote=""
            ariaLabel="Map showing your shared volunteer location"
          />
        </div>
      ) : null}
    </div>
  );
}
