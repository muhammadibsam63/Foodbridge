'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from './gsap';

// Scroll-triggered reveal. Content stays fully visible when reduced motion is requested.
export default function Reveal({ children, className, delay = 0, y = 26, stagger = false, as: Tag = 'div', duration = 0.7 }) {
  const ref = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const targets = stagger ? ref.current.children : ref.current;
        gsap.from(targets, {
          y,
          opacity: 0,
          duration,
          delay,
          ease: 'power3.out',
          stagger: stagger ? 0.09 : 0,
          immediateRender: false,
          scrollTrigger: { trigger: ref.current, start: 'top 92%', once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: ref }
  );

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
