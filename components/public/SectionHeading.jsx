import { cn } from '@/utils/cn';
import Reveal from '@/components/anim/Reveal';

// Consistent editorial section heading: eyebrow pill, oversized display title, lead copy.
export default function SectionHeading({ eyebrow, title, description, align = 'left', tone = 'light', className, children }) {
  const centered = align === 'center';
  const dark = tone === 'dark';
  return (
    <Reveal className={cn(centered && 'mx-auto max-w-3xl text-center', className)}>
      {eyebrow ? (
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em]',
            dark ? 'border-white/25 bg-white/10 text-emerald-50' : 'border-emerald-100 bg-mint/80 text-gold-deep'
          )}
        >
          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dark ? 'bg-mint' : 'bg-fresh')} aria-hidden="true" />
          {eyebrow}
        </span>
      ) : null}
      <h2
        className={cn(
          'mt-5 text-balance font-display text-[32px] font-extrabold leading-[1.08] tracking-tight sm:text-[42px] lg:text-[46px]',
          dark ? 'text-white' : 'text-ivory'
        )}
      >
        {title}
      </h2>
      {description ? (
        <p className={cn('lead mt-5', centered && 'mx-auto max-w-xl', dark && 'text-emerald-50/80')}>{description}</p>
      ) : null}
      {children}
    </Reveal>
  );
}
