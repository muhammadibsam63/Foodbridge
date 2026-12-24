import Image from 'next/image';
import { cn } from '@/utils/cn';
import Reveal from '@/components/anim/Reveal';

// Editorial inner-page hero: oversized display type, dotted texture, optional
// photo panel on the right. Used by About / How It Works / Impact / Contact /
// Available Food so every public page shares one hierarchy.
export default function PageHero({ eyebrow, title, description, image, imageAlt, children, align = 'left', className }) {
  const centered = align === 'center' && !image;
  return (
    <section className={cn('relative overflow-hidden border-b border-line bg-graphite', className)}>
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{ backgroundImage: 'radial-gradient(rgba(71,122,96,0.13) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -right-32 -top-40 h-96 w-96 rounded-full bg-mint blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-40 bottom-0 h-72 w-72 rounded-full bg-emerald-50 blur-3xl" aria-hidden="true" />
      <div
        className={cn(
          'container-x relative grid items-center gap-10 py-14 sm:py-16 lg:py-20',
          image && 'lg:grid-cols-[1.05fr_0.95fr] lg:gap-14'
        )}
      >
        <Reveal className={cn('min-w-0', centered && 'mx-auto max-w-3xl text-center')}>
          {eyebrow ? (
            <span className={cn('eyebrow', centered && 'justify-center')}>
              <span className="h-px w-7 bg-emerald/50" aria-hidden="true" />
              {eyebrow}
              {centered ? <span className="h-px w-7 bg-emerald/50" aria-hidden="true" /> : null}
            </span>
          ) : null}
          <h1 className="mt-4 text-balance font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[54px]">
            {title}
          </h1>
          {description ? <p className={cn('lead mt-5 max-w-xl', centered && 'mx-auto')}>{description}</p> : null}
          {children}
        </Reveal>
        {image ? (
          <Reveal delay={0.1} className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -right-4 -top-4 h-full w-full rounded-[32px] border border-emerald-100 bg-mint/60" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[32px] border border-line bg-graphite p-2 shadow-lift">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-emerald-50">
                <Image src={image} alt={imageAlt || ''} fill sizes="(max-width: 1024px) 92vw, 500px" className="object-cover" priority />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/35 via-transparent to-transparent" aria-hidden="true" />
              </div>
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
