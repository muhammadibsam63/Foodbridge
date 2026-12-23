'use client';

import { useEffect } from 'react';

/* Registers the FoodBridge service worker (production only).
   The worker caches static assets + an offline fallback page only;
   API, auth and dashboard traffic is never cached. */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        // Installation is an enhancement; the site works without it.
      });
    };

    if (document.readyState === 'complete') register();
    else {
      window.addEventListener('load', register, { once: true });
      return () => window.removeEventListener('load', register);
    }
    return undefined;
  }, []);

  return null;
}
