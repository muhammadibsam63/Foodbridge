'use client';

import { useEffect, useRef } from 'react';

/*
 * Decorative gold cursor ring. Desktop fine-pointer only, native cursor is
 * never hidden, and the ring is pointer-events:none — text selection, inputs
 * and touch are completely unaffected. Disabled for reduced motion.
 */
export default function CustomCursor() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let running = false;

    const loop = () => {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      el.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (Math.abs(x - rx) > 0.1 || Math.abs(y - ry) > 0.1) {
        raf = requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };
    const kick = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    const onMove = (event) => {
      x = event.clientX;
      y = event.clientY;
      el.dataset.visible = 'true';
      const interactive = event.target.closest?.('a, button, [role="button"], summary, label');
      const field = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
      el.dataset.hover = interactive && !field ? 'true' : 'false';
      el.style.opacity = field ? '0' : '';
      kick();
    };
    const onLeave = () => {
      el.dataset.visible = 'false';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <span ref={ref} className="fb-cursor-ring" data-visible="false" data-hover="false" aria-hidden="true" />;
}
