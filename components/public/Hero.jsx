'use client';

import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  faArrowRight,
  faBowlFood,
  faCircleCheck,
  faHandHoldingHeart,
  faLocationDot,
  faMobileScreenButton,
  faQrcode,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Magnetic from '@/components/anim/Magnetic';
import { gsap, useGSAP } from '@/components/anim/gsap';
import { formatNumber } from '@/utils/format';
import { cn } from '@/utils/cn';
import { ProminentInstallButton } from '@/components/pwa/InstallApp';

const WORDS = [
  { t: 'Good' },
  { t: 'Food' },
  { t: 'Deserves' },
  { t: 'A' },
  { t: 'Better', accent: true },
  { t: 'Destination.', accent: true },
];

const TRUST_POINTS = [
  { icon: faShieldHalved, text: 'Verified welfare organizations only' },
  { icon: faQrcode, text: 'One-time pickup codes and QR' },
  { icon: faLocationDot, text: 'Exact addresses stay private' },
];

export default function Hero({ stats }) {
  const root = useRef(null);
  const completed = Number(stats?.completedDonations) || 0;
  const meals = Number(stats?.mealsDistributed) || 0;
  const verifiedOrgs = Number(stats?.approvedOrganizations) || 0;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.fb-hero-word', { yPercent: 115, opacity: 0, duration: 0.85, stagger: 0.07 })
          .from('.fb-hero-fade', { y: 20, opacity: 0, duration: 0.6, stagger: 0.09 }, '-=0.55')
          .from('.fb-hero-visual', { opacity: 0, y: 28, duration: 0.9, ease: 'power2.out' }, '-=0.75')
          .from('.fb-hero-float', { y: 22, opacity: 0, duration: 0.55, stagger: 0.12, clearProps: 'opacity,transform' }, '-=0.45');
        mm.add('(min-width: 1024px)', () => {
          gsap.to('.fb-hero-photo', {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative overflow-hidden bg-obsidian">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(244,240,231,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(244,240,231,0.035) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'linear-gradient(180deg, black, transparent 85%)',
          WebkitMaskImage: 'linear-gradient(180deg, black, transparent 85%)',
        }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-gold/[0.07] blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-40 bottom-0 h-80 w-80 rounded-full bg-emeralddeep/[0.12] blur-3xl" aria-hidden="true" />

      <div className="container-x relative grid items-center gap-14 pb-24 pt-12 sm:pt-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:pb-32 lg:pt-20">
        <div className="min-w-0 max-w-[660px]">
          <div className="fb-hero-fade flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-graphite px-3.5 py-1.5 text-xs font-semibold text-cream">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-softemerald opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-softemerald" />
              </span>
              Karachi&apos;s food rescue network
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-[#E8F7EF] px-3 py-1.5 text-xs font-bold text-gold">
              <Icon icon={faCircleCheck} className="h-3.5 w-3.5" />
              {verifiedOrgs > 0 ? `${formatNumber(verifiedOrgs)} verified organizations` : 'Admin-verified organizations'}
            </span>
          </div>

          <h1 className="mt-7 font-display text-[42px] font-extrabold leading-[1.02] tracking-tight text-ivory sm:text-[58px] lg:text-[72px]">
            {WORDS.map((word, index) => (
              <span key={index} className="-mb-1.5 inline-block overflow-hidden pb-1.5 align-bottom">
                <span className={cn('fb-hero-word inline-block', word.accent && 'text-gold')}>
                  {word.t}
                  {index < WORDS.length - 1 ? ' ' : ''}
                </span>
              </span>
            ))}
          </h1>

          <p className="fb-hero-fade mt-6 max-w-lg text-[17px] leading-relaxed text-muted sm:text-lg">
            Connecting surplus food with communities that need it most. Together, we reduce food waste and create
            meaningful impact across Karachi.
          </p>

          <div className="fb-hero-fade mt-9">
            <div className="grid grid-cols-2 gap-2.5 min-[600px]:flex min-[600px]:flex-nowrap min-[600px]:items-center min-[600px]:gap-3">
              <Magnetic className="col-span-2 min-[600px]:col-auto">
                <Button
                  href="/register/donor"
                  size="lg"
                  className="h-[52px] w-full whitespace-nowrap rounded-2xl px-4 text-sm font-bold transition duration-300 min-[600px]:w-auto xl:px-6 xl:text-[15px]"
                >
                  <Icon icon={faHandHoldingHeart} className="h-4 w-4 shrink-0" />
                  Donate Food
                  <Icon icon={faArrowRight} className="h-4 w-4 shrink-0" />
                </Button>
              </Magnetic>
              <Button
                href="/available-food"
                size="lg"
                variant="outline"
                className="h-[52px] w-full whitespace-nowrap rounded-2xl px-4 text-sm font-bold transition duration-300 hover:-translate-y-0.5 min-[600px]:w-auto xl:px-6 xl:text-[15px]"
              >
                <Icon icon={faBowlFood} className="h-4 w-4 shrink-0 text-gold" />
                Explore Donations
              </Button>
              <ProminentInstallButton variant="hero" className="w-full min-[600px]:w-auto" />
            </div>
            <p className="mt-3.5 flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-[#E8F7EF] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-gold">
                <Icon icon={faMobileScreenButton} className="h-3 w-3" />
                Free app
              </span>
              Android, iPhone and desktop — no app store needed.
            </p>
          </div>

          <ul className="fb-hero-fade mt-10 grid gap-2.5 border-t border-line pt-7 sm:grid-cols-3 sm:gap-4">
            {TRUST_POINTS.map((item) => (
              <li key={item.text} className="flex items-start gap-2.5 text-[13px] font-medium leading-snug text-cream/85">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold/25 bg-charcoal text-gold">
                  <Icon icon={item.icon} className="h-3.5 w-3.5" />
                </span>
                <span className="pt-1">{item.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="fb-hero-visual relative mx-auto mb-16 w-full max-w-[540px] lg:mb-10 lg:justify-self-end">
          <div className="pointer-events-none absolute -right-5 -top-5 hidden h-full w-full rounded-[36px] border border-gold/25 sm:block" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-[36px] border border-line bg-graphite p-2.5 shadow-lift">
            <div className="relative aspect-[4/4.05] overflow-hidden rounded-[28px] bg-charcoal sm:aspect-[4/3.6]">
              <div className="fb-hero-photo absolute inset-0 scale-[1.08]">
                <Image
                  src="/images/hero.jpg"
                  alt="Volunteers packing boxes of surplus food for distribution"
                  fill
                  priority
                  sizes="(max-width: 1024px) 92vw, 520px"
                  className="object-cover"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-forest-900/70 via-forest-900/10 to-transparent" aria-hidden="true" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 sm:left-44 rounded-2xl border border-white/10 bg-obsidian/80 px-4 py-3 backdrop-blur">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-charcoal text-gold">
                  <Icon icon={faHandHoldingHeart} className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-ink">Real donations. Real pickups.</p>
                  <p className="text-[11px] leading-snug text-muted">
                    Every number on this site comes from live FoodBridge records.
                  </p>
                </div>
                <Link
                  href="/impact"
                  className="ml-auto hidden shrink-0 items-center gap-1 rounded-lg text-xs font-bold text-gold transition hover:text-gold-soft sm:inline-flex"
                >
                  Impact
                  <Icon icon={faArrowRight} className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-14 -left-2 z-0 hidden w-40 rotate-[-4deg] overflow-hidden rounded-3xl border-4 border-graphite shadow-pop sm:block lg:-left-10">
            <div className="relative aspect-[4/3] bg-charcoal">
              <Image src="/images/cooked.jpg" alt="Freshly cooked food ready to be shared" fill sizes="160px" className="object-cover" />
            </div>
          </div>

          <div className="fb-hero-float absolute -left-2 top-8 w-[242px] rounded-2xl border border-line bg-graphite/95 p-3.5 shadow-pop backdrop-blur sm:-left-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-charcoal text-gold">
                <Icon icon={faShieldHalved} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold leading-snug text-ivory">
                  {verifiedOrgs > 0 ? `${formatNumber(verifiedOrgs)} verified organizations` : 'Verified organizations'}
                </p>
                <p className="text-[11px] leading-snug text-muted">Approved by admin review before requesting</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-charcoal px-2.5 py-1.5 text-[11px] font-semibold text-cream/85">
              <span className="inline-flex items-center gap-1.5">
                <Icon icon={faLocationDot} className="h-3 w-3 text-gold" />
                Approximate area shown publicly
              </span>
              <span className="h-2 w-2 shrink-0 rounded-full bg-softemerald" aria-hidden="true" />
            </div>
          </div>

          <div className="fb-hero-float absolute -bottom-7 right-3 flex items-center gap-3 rounded-2xl border border-line bg-graphite px-4 py-3 shadow-pop sm:right-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold text-obsidian">
              <Icon icon={faQrcode} className="h-5 w-5" />
            </span>
            {completed > 0 ? (
              <div>
                <p className="num font-display text-xl font-extrabold leading-none text-ivory">
                  {formatNumber(completed)}
                  <span className="ml-1.5 align-middle text-[11px] font-semibold text-muted">donations completed</span>
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  {meals > 0 ? `${formatNumber(meals)}+ meals rescued so far` : 'Each confirmed with a one-time pickup code'}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-display text-[15px] font-extrabold leading-tight text-ivory">Pickup verified by code</p>
                <p className="mt-0.5 text-[11px] font-medium text-muted">One-time code or QR at every handover</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
