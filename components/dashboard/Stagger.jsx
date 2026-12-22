'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/components/anim/gsap';

// Dashboard page-entrance: direct children rise in with a soft stagger.
// Reduced-motion users see content immediately; transforms are cleared after.
export default function Stagger({ children, className, depKey = '', y = 14, stagger = 0.06 }) {
  const ref = useRef(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !el.children.length) return undefined;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el.children,
          { y, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: 'power3.out',
            stagger,
            clearProps: 'transform,opacity',
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [depKey] }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
