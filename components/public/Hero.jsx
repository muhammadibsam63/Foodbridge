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
        tl.from('.fb-hero-word', { yPercent: 115, opacity: 0, duration: 0.9, stagger: 0.07 })
          .from('.fb-hero-fade', { y: 22, opacity: 0, duration: 0.65, stagger: 0.09 }, '-=0.55')
          .from(
            '.fb-hero-visual',
            { opacity: 0, y: 36, scale: 0.97, duration: 1, ease: 'power2.out', clearProps: 'opacity,transform' },
            '-=0.8'
          )
          .from('.fb-hero-float', { y: 24, opacity: 0, duration: 0.55, stagger: 0.12, clearProps: 'opacity,transform' }, '-=0.5')
          .add(() => {
            // Gentle idle bob once the entrance has settled.
            gsap.to('.fb-hero-float', {
              y: -8,
              duration: 2.8,
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              stagger: 0.45,
            });
          });
        gsap.to('.fb-hero-blob', {
          y: 26,
          x: -14,
          duration: 9,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          stagger: 1.6,
        });
        mm.add('(min-width: 1024px)', () => {
          gsap.to('.fb-hero-photo', {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
          });
          gsap.to('.fb-hero-ghost', {
            xPercent: -6,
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
    <section ref={root} className="relative overflow-hidden bg-gradient-to-b from-mint/70 via-obsidian to-obsidian">
      {/* Dot grid, fading out toward the fold */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage: 'radial-gradient(rgba(18,134,90,0.14) 1px, transparent 1.5px)',
          backgroundSize: '26px 26px',
          maskImage: 'linear-gradient(180deg, black, transparent 78%)',
          WebkitMaskImage: 'linear-gradient(180deg, black, transparent 78%)',
        }}
        aria-hidden="true"
      />
      <div className="fb-hero-blob pointer-events-none absolute -right-40 -top-44 h-[520px] w-[520px] rounded-full bg-fresh/[0.16] blur-3xl" aria-hidden="true" />
      <div className="fb-hero-blob pointer-events-none absolute -left-44 bottom-10 h-96 w-96 rounded-full bg-emeralddeep/[0.14] blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute left-1/3 top-24 h-56 w-56 rounded-full bg-mint blur-3xl" aria-hidden="true" />
      {/* Oversized outlined ghost word behind the composition */}
      <p
        className="fb-hero-ghost pointer-events-none absolute -bottom-5 left-0 select-none whitespace-nowrap font-display text-[19vw] font-extrabold leading-none tracking-tight text-transparent lg:text-[240px]"
        style={{ WebkitTextStroke: '1.5px rgba(18,134,90,0.13)' }}
        aria-hidden="true"
      >
        KARACHI
      </p>

      <div className="container-x relative grid items-center gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:pb-24 lg:pt-20">
        <div className="min-w-0 max-w-[680px]">
          <div className="fb-hero-fade flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-graphite/85 px-3.5 py-1.5 text-xs font-semibold text-cream shadow-soft backdrop-blur">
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

          <h1 className="mt-7 font-display text-[clamp(2.8rem,8.5vw,5.6rem)] font-extrabold leading-[0.99] tracking-[-0.03em] text-ivory">
            {WORDS.map((word, index) => (
              <span key={index} className="-mb-2 inline-block overflow-hidden pb-2 align-bottom">
                <span
                  className={cn(
                    'fb-hero-word inline-block',
                    word.accent && 'bg-gradient-to-r from-gold-deep via-gold to-fresh bg-clip-text text-transparent'
                  )}
                >
                  {word.t}
                  {index < WORDS.length - 1 ? ' ' : ''}
                </span>
              </span>
            ))}
          </h1>

          <p className="fb-hero-fade mt-6 max-w-lg text-[17px] leading-relaxed text-muted sm:text-[19px] sm:leading-relaxed">
            Connecting surplus food with communities that need it most. Together, we reduce food waste and create
            meaningful impact across Karachi.
          </p>

          <div className="fb-hero-fade mt-9">
            <div className="grid grid-cols-2 gap-2.5 min-[600px]:flex min-[600px]:flex-nowrap min-[600px]:items-center min-[600px]:gap-3">
              <Magnetic className="col-span-2 min-[600px]:col-auto">
                <Button
                  href="/register/donor"
                  size="lg"
                  className="fb-shine relative h-[54px] w-full overflow-hidden whitespace-nowrap rounded-full px-4 text-sm font-bold transition duration-300 hover:-translate-y-0.5 min-[600px]:w-auto xl:px-7 xl:text-[15px]"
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
                className="h-[54px] w-full whitespace-nowrap rounded-full bg-graphite/85 px-4 text-sm font-bold shadow-soft backdrop-blur transition duration-300 hover:-translate-y-0.5 min-[600px]:w-auto xl:px-7 xl:text-[15px]"
              >
                <Icon icon={faBowlFood} className="h-4 w-4 shrink-0 text-gold" />
                Explore Donations
              </Button>
              <ProminentInstallButton variant="hero" className="w-full min-[600px]:w-auto" />
            </div>
            <p className="mt-3.5 flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-mint px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-gold-deep">
                <Icon icon={faMobileScreenButton} className="h-3 w-3" />
                Free app
              </span>
              Android, iPhone and desktop — no app store needed.
            </p>
          </div>

          <ul className="fb-hero-fade mt-10 grid gap-2.5 sm:grid-cols-3 sm:gap-3">
            {TRUST_POINTS.map((item) => (
              <li
                key={item.text}
                className="flex items-start gap-2.5 rounded-2xl border border-line bg-graphite/80 p-3.5 text-[13px] font-semibold leading-snug text-cream shadow-soft backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:border-gold/35"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-forest to-fresh text-white shadow-soft">
                  <Icon icon={item.icon} className="h-4 w-4" />
                </span>
                <span className="pt-1">{item.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="fb-hero-visual relative mx-auto mb-16 w-full max-w-[540px] lg:mb-10 lg:justify-self-end">
          {/* Offset arch frames behind the photo */}
          <div
            className="pointer-events-none absolute inset-0 translate-x-4 translate-y-4 rounded-b-[40px] rounded-t-[999px] border-2 border-gold/25 sm:translate-x-6 sm:translate-y-6"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 -translate-x-3 translate-y-3 rounded-b-[40px] rounded-t-[999px] bg-mint sm:-translate-x-5"
            aria-hidden="true"
          />
          <div className="relative overflow-hidden rounded-b-[40px] rounded-t-[999px] border border-line bg-graphite p-2.5 shadow-lift">
            <div className="relative aspect-[4/4.05] overflow-hidden rounded-b-[32px] rounded-t-[999px] bg-charcoal sm:aspect-[4/3.9]">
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
              <div className="absolute inset-0 bg-gradient-to-t from-forest-900/75 via-forest-900/10 to-transparent" aria-hidden="true" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-2xl border border-white/20 bg-forest-900/55 px-4 py-3 backdrop-blur-md sm:left-36">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                  <Icon icon={faHandHoldingHeart} className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-white">Real donations. Real pickups.</p>
                  <p className="text-[11px] leading-snug text-emerald-50/80">
                    Every number on this site comes from live FoodBridge records.
                  </p>
                </div>
                <Link
                  href="/impact"
                  className="ml-auto hidden shrink-0 items-center gap-1 rounded-lg text-xs font-bold text-mint transition hover:text-white sm:inline-flex"
                >
                  Impact
                  <Icon icon={faArrowRight} className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-12 left-1 z-10 hidden w-36 rotate-[-4deg] overflow-hidden rounded-3xl border-4 border-graphite shadow-pop sm:block lg:-left-6 lg:w-40">
            <div className="relative aspect-[4/3] bg-charcoal">
              <Image src="/images/cooked.jpg" alt="Freshly cooked food ready to be shared" fill sizes="160px" className="object-cover" />
            </div>
          </div>

          <div className="fb-hero-float absolute left-3 top-10 w-[min(242px,calc(100%-1.5rem))] rounded-2xl border border-white/60 bg-graphite/90 p-3.5 shadow-pop backdrop-blur-xl sm:-left-4 sm:top-14 lg:-left-8">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-forest to-fresh text-white shadow-soft">
                <Icon icon={faShieldHalved} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold leading-snug text-ivory">
                  {verifiedOrgs > 0 ? `${formatNumber(verifiedOrgs)} verified organizations` : 'Verified organizations'}
                </p>
                <p className="text-[11px] leading-snug text-muted">Approved by admin review before requesting</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-mint/80 px-2.5 py-1.5 text-[11px] font-semibold text-cream">
              <span className="inline-flex items-center gap-1.5">
                <Icon icon={faLocationDot} className="h-3 w-3 text-gold" />
                Approximate area shown publicly
              </span>
              <span className="h-2 w-2 shrink-0 rounded-full bg-softemerald" aria-hidden="true" />
            </div>
          </div>

          <div className="fb-hero-float absolute right-3 top-24 hidden items-center gap-1.5 rounded-full border border-white/25 bg-forest-900/55 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white backdrop-blur-md sm:inline-flex lg:right-5">
            <Icon icon={faLocationDot} className="h-3 w-3 text-mint" />
            Karachi
          </div>

          <div className="fb-hero-float absolute -bottom-7 right-3 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-2xl border border-white/60 bg-graphite/95 px-4 py-3 shadow-pop backdrop-blur-xl sm:right-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold to-fresh text-white shadow-gold">
              <Icon icon={faQrcode} className="h-5 w-5" />
            </span>
            {completed > 0 ? (
              <div className="min-w-0">
                <p className="num font-display text-xl font-extrabold leading-none text-ivory">
                  {formatNumber(completed)}
                  <span className="ml-1.5 align-middle text-[11px] font-semibold text-muted">donations completed</span>
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  {meals > 0 ? `${formatNumber(meals)}+ meals rescued so far` : 'Each confirmed with a one-time pickup code'}
                </p>
              </div>
            ) : (
              <div className="min-w-0">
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
