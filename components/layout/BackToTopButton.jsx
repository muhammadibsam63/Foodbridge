'use client';

import { faArrowUp } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';

export default function BackToTopButton() {
  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-emerald-50/85 transition duration-300 hover:-translate-y-0.5 hover:border-mint/40 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint/70 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      Back to top
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mint/15 text-mint transition duration-300 group-hover:bg-mint group-hover:text-forest-900 motion-reduce:transition-none">
        <Icon
          icon={faArrowUp}
          className="h-3 w-3 transition-transform duration-300 group-hover:-translate-y-px motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
        />
      </span>
    </button>
  );
}
