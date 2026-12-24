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
import { ProminentInstallButton } from '@/components/pwa/InstallApp';

const TRUST_POINTS = [
  { icon: faShieldHalved, text: 'Verified organizations only' },
  { icon: faQrcode, text: 'One-time pickup codes' },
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
        tl.from('.fb-hero-line', { yPercent: 110, opacity: 0, duration: 0.95, stagger: 0.12 })
          .from('.fb-hero-fade', { y: 24, opacity: 0, duration: 0.7, stagger: 0.1 }, '-=0.6')
          .from(
            '.fb-hero-visual',
            { opacity: 0, y: 40, scale: 0.98, duration: 1.05, ease: 'power2.out', clearProps: 'opacity,transform' },
            '-=0.85'
          )
          .from('.fb-hero-float', { y: 26, opacity: 0, duration: 0.6, clearProps: 'opacity,transform' }, '-=0.45')
          .add(() => {
            gsap.to('.fb-hero-float', { y: -7, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
          });
        gsap.to('.fb-hero-blob', {
          y: 24,
          x: -12,
          duration: 10,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          stagger: 1.8,
        });
        mm.add('(min-width: 1024px)', () => {
          gsap.to('.fb-hero-photo', {
            yPercent: 5,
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
    <section ref={root} className="relative overflow-hidden bg-gradient-to-b from-mint/80 via-obsidian to-obsidian">
      {/* Soft dot grid, fading toward the fold */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(rgba(18,134,90,0.13) 1px, transparent 1.5px)',
          backgroundSize: '26px 26px',
          maskImage: 'linear-gradient(180deg, black, transparent 72%)',
          WebkitMaskImage: 'linear-gradient(180deg, black, transparent 72%)',
        }}
        aria-hidden="true"
      />
      <div className="fb-hero-blob pointer-events-none absolute -right-44 -top-48 h-[560px] w-[560px] rounded-full bg-fresh/[0.15] blur-3xl" aria-hidden="true" />
      <div className="fb-hero-blob pointer-events-none absolute -left-48 bottom-0 h-[420px] w-[420px] rounded-full bg-emeralddeep/[0.13] blur-3xl" aria-hidden="true" />

      <div className="container-x relative grid items-center gap-16 pb-24 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-28 lg:pt-24">
        {/* Copy */}
        <div className="min-w-0 max-w-[640px]">
          <div className="fb-hero-fade flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-graphite/90 px-3.5 py-1.5 text-xs font-semibold text-cream shadow-soft">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-softemerald opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-softemerald" />
              </span>
              Karachi&apos;s food rescue network
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-mint px-3 py-1.5 text-xs font-bold text-gold-deep shadow-soft">
              <Icon icon={faCircleCheck} className="h-3.5 w-3.5" />
              {verifiedOrgs > 0 ? `${formatNumber(verifiedOrgs)} verified organizations` : 'Admin-verified organizations'}
            </span>
          </div>

          <h1 className="mt-8 font-display text-[clamp(2.9rem,6.4vw,5rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-ivory">
            <span className="block overflow-hidden pb-1">
              <span className="fb-hero-line block">Good Food</span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="fb-hero-line block">Deserves A</span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="fb-hero-line block bg-gradient-to-r from-gold-deep via-gold to-fresh bg-clip-text text-transparent">
                Better
              </span>
            </span>
            <span className="block overflow-hidden pb-3">
              <span className="fb-hero-line relative inline-block">
                <span className="bg-gradient-to-r from-gold-deep via-gold to-fresh bg-clip-text text-transparent">
                  Destination.
                </span>
                <svg
                  className="absolute -bottom-1 left-0 w-full text-fresh/70"
                  viewBox="0 0 320 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M3 9C80 3 200 2 317 7" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>
            </span>
          </h1>

          <p className="fb-hero-fade mt-6 max-w-[520px] text-[17px] leading-relaxed text-muted sm:text-lg sm:leading-relaxed">
            We connect surplus food from donors with verified welfare organizations across Karachi — safely, quickly,
            and with a complete record of every pickup.
          </p>

          <div className="fb-hero-fade mt-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <Magnetic>
                <Button
                  href="/register/donor"
                  size="lg"
                  className="fb-shine relative h-[56px] overflow-hidden whitespace-nowrap rounded-full px-6 text-sm font-bold shadow-lift transition duration-300 hover:-translate-y-0.5"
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
                className="h-[56px] whitespace-nowrap rounded-full bg-graphite/90 px-6 text-sm font-bold shadow-soft transition duration-300 hover:-translate-y-0.5"
              >
                <Icon icon={faBowlFood} className="h-4 w-4 shrink-0 text-gold" />
                Explore Donations
              </Button>
              <ProminentInstallButton variant="hero" />
            </div>
            <p className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-mint px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-gold-deep">
                <Icon icon={faMobileScreenButton} className="h-3 w-3" />
                Free app
              </span>
              Android, iPhone and desktop — no app store needed.
            </p>
          </div>

          <ul className="fb-hero-fade mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line/80 pt-6">
            {TRUST_POINTS.map((item) => (
              <li key={item.text} className="flex items-center gap-2.5 text-[13px] font-semibold text-cream">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint text-gold-deep">
                  <Icon icon={item.icon} className="h-3.5 w-3.5" />
                </span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        {/* Visual */}
        <div className="fb-hero-visual relative mx-auto w-full max-w-[520px] lg:mt-14 lg:self-start lg:justify-self-end">
          {/* Decorative dashed ring + soft halo */}
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border-2 border-dashed border-gold/30 sm:h-56 sm:w-56"
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute inset-6 rounded-full bg-fresh/20 blur-3xl" aria-hidden="true" />

          {/* Gradient-ring arch frame */}
          <div className="relative rounded-b-[44px] rounded-t-[999px] bg-gradient-to-b from-fresh via-gold/60 to-forest p-[3px] shadow-lift">
            <div className="overflow-hidden rounded-b-[41px] rounded-t-[999px] bg-graphite p-2">
              <div className="relative aspect-[4/4.15] overflow-hidden rounded-b-[34px] rounded-t-[999px] bg-charcoal sm:aspect-[4/3.95]">
                <div className="fb-hero-photo absolute inset-0 scale-[1.07]">
                  <Image
                    src="/images/hero.jpg"
                    alt="Volunteers packing boxes of surplus food for distribution"
                    fill
                    priority
                    sizes="(max-width: 1024px) 92vw, 520px"
                    className="object-cover"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/45 via-transparent to-transparent" aria-hidden="true" />

                {/* Small verified badge, fully inside the photo */}
                <span className="absolute right-6 top-20 sm:right-10 sm:top-24 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-forest-900/60 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white backdrop-blur-md sm:top-20">
                  <Icon icon={faShieldHalved} className="h-3 w-3 text-mint" />
                  Verified network
                </span>
              </div>
            </div>
          </div>

          {/* ONE clean floating glass stat card (real data) */}
          <div className="fb-hero-float absolute -bottom-8 left-4 right-4 flex items-center gap-4 rounded-3xl border border-white/70 bg-graphite/95 px-5 py-4 shadow-pop backdrop-blur-xl sm:left-8 sm:right-auto sm:min-w-[320px]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-forest to-fresh text-white shadow-lift">
              <Icon icon={faHandHoldingHeart} className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              {completed > 0 ? (
                <>
                  <p className="num font-display text-[22px] font-extrabold leading-none text-ivory">
                    {formatNumber(completed)} donations completed
                  </p>
                  <p className="mt-1.5 text-[12.5px] font-medium leading-snug text-muted">
                    {meals > 0
                      ? `${formatNumber(meals)}+ meals rescued across Karachi`
                      : 'Every handover confirmed with a one-time code'}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display text-[17px] font-extrabold leading-tight text-ivory">Real donations. Real pickups.</p>
                  <p className="mt-1 text-[12.5px] font-medium leading-snug text-muted">
                    Every number here comes from live FoodBridge records.
                  </p>
                </>
              )}
            </div>
            <Link
              href="/impact"
              aria-label="See the full impact report"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint text-gold-deep transition hover:bg-gold hover:text-white"
            >
              <Icon icon={faArrowRight} className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
