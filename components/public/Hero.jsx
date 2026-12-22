'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { ArrowRight, Bot, HeartHandshake, MapPin, QrCode, Sparkles } from 'lucide-react';
import Button from '@/components/ui/Button';
import { gsap, useGSAP } from '@/components/anim/gsap';
import { formatNumber } from '@/utils/format';
import { cn } from '@/utils/cn';

const WORDS = [
  { t: 'Good' },
  { t: 'Food' },
  { t: 'Deserves' },
  { t: 'a' },
  { t: 'Better', accent: true },
  { t: 'Destination.', accent: true },
];

const HIGHLIGHTS = [
  { icon: HeartHandshake, text: 'Verified welfare organizations only' },
  { icon: QrCode, text: 'One-time pickup codes and QR tokens' },
  { icon: Bot, text: 'AI helps write clear donation details' },
];

export default function Hero({ stats }) {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.fb-hero-word', { yPercent: 115, opacity: 0, duration: 0.85, stagger: 0.07 })
          .from('.fb-hero-fade', { y: 18, opacity: 0, duration: 0.6, stagger: 0.09 }, '-=0.55')
          .from('.fb-hero-visual', { opacity: 0, scale: 0.96, duration: 0.9, ease: 'power2.out' }, '-=0.75')
          .from('.fb-hero-float', { y: 26, opacity: 0, duration: 0.55, stagger: 0.12 }, '-=0.45');

        gsap.utils.toArray('.fb-hero-float').forEach((el, index) => {
          gsap.to(el, {
            y: index % 2 === 0 ? -9 : 9,
            duration: 2.8 + index * 0.4,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: 1.3 + index * 0.25,
          });
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[520px] bg-[radial-gradient(60%_60%_at_70%_10%,rgba(221,245,232,0.9),transparent_70%)]" aria-hidden="true" />
      <div className="container-x relative grid items-center gap-12 pb-16 pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:pb-24 lg:pt-16">
        <div className="max-w-xl">
          <div className="fb-hero-fade inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-3.5 py-1.5 text-xs font-semibold text-forest shadow-soft">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald" />
            </span>
            Karachi&apos;s food rescue network
            <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[11px] font-bold text-forest">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              AI-assisted
            </span>
          </div>

          <h1 className="mt-5 font-display text-[38px] font-extrabold leading-[1.06] tracking-tight text-ink sm:text-[50px] lg:text-[58px]">
            {WORDS.map((word, index) => (
              <span key={index} className="-mb-1 inline-block overflow-hidden pb-1 align-bottom">
                <span className={cn('fb-hero-word inline-block', word.accent && 'text-emerald')}>{word.t}&nbsp;</span>
              </span>
            ))}
          </h1>

          <p className="fb-hero-fade mt-5 max-w-lg text-[17px] leading-relaxed text-muted">
            Connecting surplus food with communities that need it most. Together, we can reduce waste and create
            meaningful impact across Karachi.
          </p>

          <div className="fb-hero-fade mt-8 flex flex-wrap items-center gap-3">
            <Button href="/register/donor" size="lg">
              Donate Food
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button href="/available-food" size="lg" variant="outline">
              Explore Donations
            </Button>
          </div>

          <ul className="fb-hero-fade mt-8 flex flex-wrap gap-x-6 gap-y-2.5">
            {HIGHLIGHTS.map((item) => (
              <li key={item.text} className="flex items-center gap-2 text-[13px] font-medium text-ink/80">
                <item.icon className="h-4 w-4 text-emerald" aria-hidden="true" />
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="fb-hero-visual relative mx-auto w-full max-w-[520px]">
          <div className="absolute -right-8 -top-10 h-52 w-52 rounded-full bg-mint blur-2xl" aria-hidden="true" />
          <div className="absolute -bottom-12 -left-10 h-60 w-60 rounded-full bg-emerald-100/80 blur-3xl" aria-hidden="true" />

          <div className="relative overflow-hidden rounded-[32px] border border-line bg-white p-2.5 shadow-lift">
            <div className="relative aspect-[4/4.15] overflow-hidden rounded-[24px] bg-emerald-50">
              <Image
                src="/images/hero.jpg"
                alt="Volunteers packing boxes of surplus food for distribution"
                fill
                priority
                sizes="(max-width: 1024px) 92vw, 500px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-900/55 via-forest-900/5 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-2xl bg-white/92 px-3.5 py-3 backdrop-blur">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
                  <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-ink">Real donations. Real pickups.</p>
                  <p className="text-[11px] leading-snug text-muted">Every number on this site comes from live FoodBridge records.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="fb-hero-float absolute -left-4 top-10 hidden w-[214px] rounded-2xl border border-line bg-white/95 p-3.5 shadow-pop backdrop-blur sm:block">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald">
                <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-ink">Surplus food listed</p>
                <p className="text-[11px] text-muted">Gulshan-e-Iqbal · 40 servings</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-canvas px-2.5 py-1.5 text-[11px] font-semibold text-forest">
              <span>Approximate area shown</span>
              <span className="h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
            </div>
          </div>

          <div className="fb-hero-float absolute -right-4 top-[46%] hidden w-[212px] rounded-2xl border border-line bg-white/95 p-3.5 shadow-pop backdrop-blur sm:block">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
                <Bot className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[13px] font-bold text-ink">AI description draft</p>
                <p className="text-[11px] text-muted">Donor reviews before publishing</p>
              </div>
            </div>
          </div>

          <div className="fb-hero-float absolute -bottom-6 right-4 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-pop">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-white">
              <QrCode className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="num text-lg font-extrabold leading-none text-ink">{formatNumber(stats.completedDonations)}</p>
              <p className="mt-1 text-[11px] font-medium text-muted">donations completed</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
