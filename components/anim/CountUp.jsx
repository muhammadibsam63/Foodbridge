'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from './gsap';

function formatNumber(value, decimals) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: 0 }).format(value);
}

// Animated number that counts up to the real value when it scrolls into view.
export default function CountUp({ value = 0, decimals = 0, prefix = '', suffix = '', className, duration = 1.6 }) {
  const ref = useRef(null);
  const end = Number(value) || 0;

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return undefined;
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const counter = { value: 0 };
        gsap.to(counter, {
          value: end,
          duration,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 94%', once: true },
          onUpdate: () => {
            el.textContent = `${prefix}${formatNumber(counter.value, decimals)}${suffix}`;
          },
        });
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        el.textContent = `${prefix}${formatNumber(end, decimals)}${suffix}`;
      });

      return () => mm.revert();
    },
    { scope: ref, dependencies: [end] }
  );

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatNumber(end, decimals)}
      {suffix}
    </span>
  );
}
