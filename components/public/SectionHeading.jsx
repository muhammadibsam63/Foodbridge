import { cn } from '@/utils/cn';
import Reveal from '@/components/anim/Reveal';

// Consistent editorial section heading: eyebrow rule, display title, lead copy.
export default function SectionHeading({ eyebrow, title, description, align = 'left', tone = 'light', className, children }) {
  const centered = align === 'center';
  const dark = tone === 'dark';
  return (
    <Reveal className={cn(centered && 'mx-auto max-w-2xl text-center', className)}>
      {eyebrow ? (
        <span className={cn('eyebrow', centered && 'justify-center', dark && 'text-mint')}>
          <span className={cn('h-px w-7', dark ? 'bg-mint/60' : 'bg-emerald/50')} aria-hidden="true" />
          {eyebrow}
          {centered ? <span className={cn('h-px w-7', dark ? 'bg-mint/60' : 'bg-emerald/50')} aria-hidden="true" /> : null}
        </span>
      ) : null}
      <h2 className={cn('h-section mt-4 text-balance', dark && 'text-white')}>{title}</h2>
      {description ? <p className={cn('lead mt-4', centered && 'mx-auto max-w-xl', dark && 'text-emerald-50/80')}>{description}</p> : null}
      {children}
    </Reveal>
  );
}
