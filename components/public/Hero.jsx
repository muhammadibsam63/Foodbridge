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
  faRobot,
  faShieldHalved,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import { gsap, useGSAP } from '@/components/anim/gsap';
import { formatNumber } from '@/utils/format';
import { cn } from '@/utils/cn';
import { ProminentInstallButton } from '@/components/pwa/InstallApp';

const WORDS = [
  { t: 'Good' },
  { t: 'Food' },
  { t: 'Deserves' },
  { t: 'a' },
  { t: 'Better', accent: true },
  { t: 'Destination.', accent: true },
];

const TRUST_POINTS = [
  { icon: faShieldHalved, text: 'Verified welfare organizations only' },
  { icon: faQrcode, text: 'One-time pickup codes and QR' },
  { icon: faRobot, text: 'AI-assisted listings, donor-approved' },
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
          .from('.fb-hero-visual', { opacity: 0, y: 28, scale: 0.97, duration: 0.9, ease: 'power2.out' }, '-=0.75')
          .from('.fb-hero-float', { y: 26, opacity: 0, duration: 0.55, stagger: 0.12, clearProps: 'opacity' }, '-=0.45');

        gsap.utils.toArray('.fb-hero-float').forEach((el, index) => {
          gsap.to(el, {
            y: index % 2 === 0 ? -9 : 9,
            duration: 2.8 + index * 0.4,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: 1.4 + index * 0.25,
          });
        });

        gsap.to('.fb-hero-ring', { rotate: 360, duration: 60, repeat: -1, ease: 'none' });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative overflow-hidden">
      {/* Atmosphere: dotted texture, mint glows, rotating dashed ring */}
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{ backgroundImage: 'radial-gradient(rgba(18,134,90,0.12) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -top-32 right-0 h-[480px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(232,247,239,0.95),transparent)]" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-40 top-64 h-80 w-80 rounded-full bg-emerald-50 blur-3xl" aria-hidden="true" />
      <svg
        className="fb-hero-ring pointer-events-none absolute -right-24 top-10 hidden h-72 w-72 text-emerald/25 lg:block"
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="50" cy="50" r="48" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 4" />
        <circle cx="50" cy="2" r="2.4" fill="currentColor" />
      </svg>

      <div className="container-x relative grid items-center gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.14fr_0.86fr] lg:gap-10 lg:pb-28 lg:pt-20">
        <div className="min-w-0 max-w-[640px]">
          <div className="fb-hero-fade flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-3.5 py-1.5 text-xs font-semibold text-forest shadow-soft">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald" />
              </span>
              Karachi&apos;s food rescue network
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1.5 text-xs font-bold text-white shadow-soft">
              <Icon icon={faWandMagicSparkles} className="h-3 w-3 text-mint" />
              AI-assisted
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/80 px-3 py-1.5 text-xs font-semibold text-ink">
              <Icon icon={faCircleCheck} className="h-3.5 w-3.5 text-emerald" />
              {verifiedOrgs > 0 ? `${formatNumber(verifiedOrgs)} verified organizations` : 'Admin-verified organizations'}
            </span>
          </div>

          <h1 className="mt-6 font-display text-[42px] font-extrabold leading-[1.03] tracking-tight text-ink sm:text-[56px] lg:text-[68px]">
            {WORDS.map((word, index) => (
              <span key={index} className="-mb-1.5 inline-block overflow-hidden pb-1.5 align-bottom">
                <span className={cn('fb-hero-word inline-block', word.accent && 'bg-gradient-to-r from-forest via-emerald to-fresh bg-clip-text text-transparent')}>
                  {word.t}
                  {index < WORDS.length - 1 ? '\u00A0' : ''}
                </span>
              </span>
            ))}
          </h1>

          <p className="fb-hero-fade mt-5 max-w-lg text-[17px] leading-relaxed text-muted sm:text-lg">
            Connecting surplus food with communities that need it most. Together, we reduce food waste and create
            meaningful impact across Karachi.
          </p>

          {/* One aligned CTA row: Donate + Explore + Install share height,
              radius and rhythm on desktop; on phones Donate spans the row
              and Explore / Install sit side by side underneath. */}
          <div className="fb-hero-fade mt-8">
            <div className="grid grid-cols-2 gap-2.5 min-[600px]:flex min-[600px]:flex-nowrap min-[600px]:items-center min-[600px]:gap-3">
              <Button
                href="/register/donor"
                size="lg"
                className="col-span-2 h-[52px] w-full whitespace-nowrap rounded-2xl px-4 text-sm font-bold shadow-lift transition duration-300 hover:-translate-y-0.5 min-[600px]:col-auto min-[600px]:w-auto xl:px-6 xl:text-[15px]"
              >
                <Icon icon={faHandHoldingHeart} className="h-4 w-4 shrink-0" />
                Donate Food
                <Icon icon={faArrowRight} className="h-4 w-4 shrink-0" />
              </Button>
              <Button
                href="/available-food"
                size="lg"
                variant="outline"
                className="h-[52px] w-full whitespace-nowrap rounded-2xl bg-white/85 px-4 text-sm font-bold shadow-soft backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:shadow-lift min-[600px]:w-auto xl:px-6 xl:text-[15px]"
              >
                <Icon icon={faBowlFood} className="h-4 w-4 shrink-0 text-emerald" />
                Explore Donations
              </Button>
              <ProminentInstallButton variant="hero" className="w-full min-[600px]:w-auto" />
            </div>
            <p className="mt-3 flex items-center gap-2 text-[12.5px] font-medium text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-white/85 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-forest shadow-soft">
                <Icon icon={faMobileScreenButton} className="h-3 w-3 text-emerald" />
                Free app
              </span>
              Android, iPhone and desktop — no app store needed.
            </p>
          </div>

          <ul className="fb-hero-fade mt-9 grid gap-2.5 border-t border-line/80 pt-6 sm:grid-cols-3 sm:gap-4">
            {TRUST_POINTS.map((item) => (
              <li key={item.text} className="flex items-start gap-2.5 text-[13px] font-medium leading-snug text-ink/85">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-mint text-forest">
                  <Icon icon={item.icon} className="h-3.5 w-3.5" />
                </span>
                <span className="pt-1">{item.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Layered photo collage with floating real-stat cards */}
        <div className="fb-hero-visual relative mx-auto mb-10 w-full max-w-[540px] lg:mb-6 lg:justify-self-end">
          <div className="absolute -right-6 -top-8 h-52 w-52 rounded-full bg-mint blur-2xl" aria-hidden="true" />
          <div className="absolute -bottom-14 -left-8 h-64 w-64 rounded-full bg-emerald-100/80 blur-3xl" aria-hidden="true" />
          <div className="absolute -left-3 top-6 hidden h-24 w-24 rounded-[28px] border border-emerald-100 bg-white/60 sm:block" aria-hidden="true" />

          <div className="relative overflow-hidden rounded-[36px] border border-line bg-white p-2.5 shadow-lift">
            <div className="relative aspect-[4/4.05] overflow-hidden rounded-[28px] bg-emerald-50 sm:aspect-[4/3.6]">
              <Image
                src="/images/hero.jpg"
                alt="Volunteers packing boxes of surplus food for distribution"
                fill
                priority
                sizes="(max-width: 1024px) 92vw, 520px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-900/60 via-forest-900/5 to-transparent" aria-hidden="true" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-soft backdrop-blur">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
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
                  className="ml-auto hidden shrink-0 items-center gap-1 rounded-lg text-xs font-bold text-emerald transition hover:text-forest sm:inline-flex"
                >
                  Impact
                  <Icon icon={faArrowRight} className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* Small overlapping photo */}
          <div className="absolute -bottom-8 -left-2 hidden w-40 rotate-[-4deg] overflow-hidden rounded-3xl border-4 border-white shadow-pop sm:block lg:-left-10">
            <div className="relative aspect-[4/3] bg-emerald-50">
              <Image
                src="/images/cooked.jpg"
                alt="Freshly cooked food ready to be shared"
                fill
                sizes="160px"
                className="object-cover"
              />
            </div>
          </div>

          {/* Floating: verified organizations (real count when available) */}
          <div className="fb-hero-float absolute -left-2 top-8 w-[242px] rounded-2xl border border-emerald-100 bg-white/95 p-3.5 shadow-pop ring-1 ring-white/60 backdrop-blur sm:-left-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald">
                <Icon icon={faShieldHalved} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold leading-snug text-ink">
                  {verifiedOrgs > 0 ? `${formatNumber(verifiedOrgs)} verified organizations` : 'Verified organizations'}
                </p>
                <p className="text-[11px] leading-snug text-muted">Approved by admin review before requesting</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-canvas px-2.5 py-1.5 text-[11px] font-semibold text-forest">
              <span className="inline-flex items-center gap-1.5">
                <Icon icon={faLocationDot} className="h-3 w-3 text-emerald" />
                Approximate area shown publicly
              </span>
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald" aria-hidden="true" />
            </div>
          </div>

          {/* Floating: AI matching */}
          <div className="fb-hero-float absolute -right-2 top-[42%] hidden w-[214px] rounded-2xl border border-emerald-100 bg-white/95 p-3.5 shadow-pop ring-1 ring-white/60 backdrop-blur md:block lg:-right-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
                <Icon icon={faRobot} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-ink">AI-assisted matching</p>
                <p className="text-[11px] leading-snug text-muted">Ranked by area, capacity and pickup history</p>
              </div>
            </div>
          </div>

          {/* Floating: real completed / meals stat, honest process card until data exists */}
          <div className="fb-hero-float absolute -bottom-7 right-3 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-pop sm:right-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest text-white">
              <Icon icon={faQrcode} className="h-5 w-5" />
            </span>
            {completed > 0 ? (
              <div>
                <p className="num font-display text-xl font-extrabold leading-none text-ink">
                  {formatNumber(completed)}
                  <span className="ml-1.5 align-middle text-[11px] font-semibold text-muted">donations completed</span>
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  {meals > 0 ? `${formatNumber(meals)}+ meals rescued so far` : 'Each confirmed with a one-time pickup code'}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-display text-[15px] font-extrabold leading-tight text-ink">Pickup verified by code</p>
                <p className="mt-0.5 text-[11px] font-medium text-muted">One-time code or QR at every handover</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
