import Link from 'next/link';
import { faEye, faFlask } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { isPublicDemoMode } from '@/lib/demoMode';

/**
 * Slim demo-mode bar rendered at the very top of the root layout (normal
 * flow, above the sticky public navbar / dashboard header). Renders nothing
 * unless NEXT_PUBLIC_DEMO_MODE=true, so production is untouched.
 */
export default function DemoBanner() {
  if (!isPublicDemoMode()) return null;

  return (
    <div
      role="note"
      aria-label="Demo mode notice"
      className="relative z-40 bg-gradient-to-r from-[#96690F] via-[#075C42] to-[#96690F] text-white"
    >
      <div className="mx-auto flex min-h-9 w-full max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-0.5 px-4 py-1.5 text-center sm:px-6">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em]">
          <Icon icon={faFlask} className="h-3.5 w-3.5" />
          Demo Mode
        </span>
        <span className="hidden h-3.5 w-px bg-graphite/40 sm:block" aria-hidden="true" />
        <p className="text-xs font-medium leading-snug text-white/95">
          Presentation data only. Real production data is not affected.
        </p>
        <Link
          href="/demo-guide"
          className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Icon icon={faEye} className="h-3 w-3" />
          Demo Guide
        </Link>
      </div>
    </div>
  );
}
