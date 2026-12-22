'use client';

import { useEffect, useRef, useState } from 'react';
import { LogoMark } from '@/components/ui/Logo';
import { gsap } from './gsap';

// Branded preloader for the home page. Progress follows real page readiness
// (document load state and web fonts), not a fixed timer.
export default function Preloader() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const rootRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const alreadyShown = sessionStorage.getItem('fb_preloader_shown') === '1';
    if (reduceMotion || alreadyShown) return undefined;

    sessionStorage.setItem('fb_preloader_shown', '1');
    setVisible(true);

    const startedAt = performance.now();
    let raf = 0;
    let current = 0;
    let finished = false;

    const fontsReady = () =>
      !document.fonts || document.fonts.status === 'loaded' || document.fonts.status === 'error';

    const finish = () => {
      if (finished) return;
      finished = true;
      setProgress(100);
      const node = rootRef.current;
      const unmount = () => setVisible(false);
      if (node) {
        gsap.to(node, { opacity: 0, duration: 0.45, ease: 'power2.inOut', delay: 0.15, onComplete: unmount });
      } else {
        unmount();
      }
    };

    const tick = () => {
      if (finished) return;
      const elapsed = performance.now() - startedAt;
      const loaded = document.readyState === 'complete' && fontsReady();
      const minimumTimeReached = elapsed > 550;
      const target = loaded ? 100 : document.readyState === 'interactive' ? 72 : elapsed > 3000 ? 90 : 38;

      current += (target - current) * 0.16;
      if (current > 99.5 && target === 100) current = 100;
      setProgress(Math.round(Math.min(100, current)));

      if (loaded && minimumTimeReached && current > 94) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      finished = true;
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-canvas"
      role="status"
      aria-live="polite"
      aria-label="Loading FoodBridge"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <span className="absolute -inset-4 rounded-[26px] bg-mint/70 blur-xl" aria-hidden="true" />
          <LogoMark className="relative h-16 w-16 drop-shadow-sm" />
        </div>
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold tracking-tight text-ink">
            Food<span className="text-emerald">Bridge</span>
          </p>
          <p className="mt-1 text-[13px] font-medium tracking-wide text-muted">Rescue Food. Reduce Waste. Feed Hope.</p>
        </div>
        <div className="h-1.5 w-56 overflow-hidden rounded-full bg-emerald-100" aria-hidden="true">
          <div className="h-full rounded-full bg-emerald transition-[width] duration-200 ease-out" style={{ width: `${progress}%` }} />
        </div>
        <p className="num text-xs font-semibold text-muted">{progress}%</p>
      </div>
    </div>
  );
}
