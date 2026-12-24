'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  faArrowLeft,
  faCircleCheck,
  faHandHoldingHeart,
  faLeaf,
  faLocationDot,
  faQrcode,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Logo from '@/components/ui/Logo';
import { gsap } from '@/components/anim/gsap';
import { prefersReducedMotion } from './authUi';

const POINTS = [
  'Structured food safety checks before listing',
  'Verified organizations and private pickup addresses',
  'One-time pickup codes and full activity records',
];

const HIGHLIGHTS = [
  { icon: faShieldHalved, label: 'Verified organizations' },
  { icon: faQrcode, label: 'Pickup codes' },
  { icon: faLocationDot, label: 'Across Karachi' },
];

export default function AuthShell({ children }) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('[data-shell-brand]', {
        x: -28,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
      gsap.from('[data-shell-point]', {
        y: 14,
        opacity: 0,
        duration: 0.5,
        delay: 0.25,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
      gsap.from('[data-shell-form]', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        delay: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="grid min-h-dvh bg-canvas lg:h-dvh lg:grid-cols-[1.02fr_1fr] lg:overflow-hidden">
      {/* Desktop brand panel */}
      <aside className="relative hidden overflow-hidden bg-forest-900 text-white lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:justify-between">
        <div className="absolute inset-0" aria-hidden="true">
          <Image src="/images/hero.jpg" alt="" fill priority sizes="52vw" className="object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-br from-forest-900/95 via-forest/85 to-emerald-800/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-900/90 via-transparent to-forest-900/30" />
        </div>
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage: 'radial-gradient(rgba(233,227,215,0.9) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute -right-28 top-16 h-80 w-80 rounded-full bg-gold/[0.08] blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-emeralddeep/[0.14] blur-3xl" aria-hidden="true" />
        <span className="pointer-events-none absolute -right-10 bottom-24 text-white/[0.06]" aria-hidden="true">
          <Icon icon={faHandHoldingHeart} className="h-64 w-64" />
        </span>

        <div data-shell-brand className="relative p-10 xl:p-12">
          <Logo variant="light" href="/" />
        </div>

        <div data-shell-brand className="relative px-10 pb-8 xl:px-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-50 backdrop-blur">
            <Icon icon={faLeaf} className="h-3 w-3" />
            Food rescue, made simple
          </span>
          <h2 className="mt-6 max-w-xl font-display text-[44px] font-extrabold leading-[1.05] tracking-tight text-white xl:text-[52px]">
            Rescue Food.
            <br />
            Reduce Waste.
            <br />
            <span className="bg-gradient-to-r from-charcoal via-[#12865A] to-fresh bg-clip-text text-transparent">Feed Hope.</span>
          </h2>
          <p className="mt-5 max-w-lg text-[15.5px] leading-relaxed text-emerald-50/85">
            Join Karachi&apos;s food rescue network. Donors list surplus food in minutes. Verified welfare
            organizations collect it safely with a one-time pickup code.
          </p>

          <ul className="mt-8 space-y-3.5 text-[15px] font-medium">
            {POINTS.map((point) => (
              <li key={point} data-shell-point className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold text-obsidian">
                  <Icon icon={faCircleCheck} className="h-3.5 w-3.5" />
                </span>
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-wrap gap-2.5">
            {HIGHLIGHTS.map(({ icon, label }) => (
              <span
                key={label}
                data-shell-point
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[13px] font-semibold text-white backdrop-blur"
              >
                <Icon icon={icon} className="h-4 w-4 text-emerald-50" />
                {label}
              </span>
            ))}
          </div>
        </div>

        <p className="relative px-10 pb-10 text-xs leading-relaxed text-emerald-50/60 xl:px-12">
          FoodBridge does not certify food as safe. Receiving organizations inspect every donation.
        </p>
      </aside>

      {/* Form side */}
      <main className="relative flex min-h-dvh min-w-0 flex-col overflow-x-clip lg:h-full lg:min-h-0 lg:overflow-y-auto">
        {/* Compact mobile brand strip */}
        <div className="relative overflow-hidden bg-forest-900 text-white lg:hidden">
          <Image src="/images/hero.jpg" alt="" fill priority sizes="100vw" className="object-cover opacity-40" aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-900/95 via-forest/85 to-emerald-800/60" aria-hidden="true" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage: 'radial-gradient(rgba(233,227,215,0.9) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
            aria-hidden="true"
          />
          <div className="relative px-5 pb-6 pt-5 sm:px-8">
            <div className="flex items-center justify-between gap-3">
              <Logo variant="light" href="/" />
              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[13px] font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <Icon icon={faArrowLeft} className="h-3.5 w-3.5" />
                Home
              </Link>
            </div>
            <p className="mt-4 font-display text-[22px] font-extrabold leading-snug tracking-tight">
              Rescue Food. Reduce Waste. <span className="text-emerald-50">Feed Hope.</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {HIGHLIGHTS.map(({ icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold backdrop-blur"
                >
                  <Icon icon={icon} className="h-3 w-3 text-emerald-50" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div
          className="pointer-events-none absolute -right-32 top-40 h-72 w-72 rounded-full bg-gold/[0.06] blur-3xl lg:-top-32"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-36 -left-28 h-72 w-72 rounded-full bg-emeralddeep/[0.10] blur-3xl"
          aria-hidden="true"
        />

        <div className="relative hidden items-center justify-end px-8 py-5 lg:flex">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-graphite/80 px-3.5 py-2 text-sm font-semibold text-muted shadow-soft backdrop-blur transition hover:border-emerald/40 hover:text-softemerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/40"
          >
            <Icon icon={faArrowLeft} className="h-4 w-4" />
            Back to home
          </Link>
        </div>

        <div className="relative flex flex-1 items-start justify-center px-4 pb-12 pt-6 min-[400px]:px-5 sm:px-8 lg:items-center lg:py-10">
          <div data-shell-form className="w-full min-w-0 max-w-[640px]">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
