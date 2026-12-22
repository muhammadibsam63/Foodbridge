'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  faArrowUp,
  faEnvelope,
  faHandHoldingHeart,
  faQrcode,
  faShieldHalved,
  faStar,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import { faInstagram, faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import Icon from '@/components/ui/Icon';
import { LogoMark } from '@/components/ui/Logo';
import { SITE_CONFIG, whatsappLink } from '@/lib/siteConfig';
import { gsap, useGSAP } from '@/components/anim/gsap';

const PLATFORM_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/available-food', label: 'Available Food' },
  { href: '/impact', label: 'Impact' },
  { href: '/#faq', label: 'FAQ' },
];

const ACTION_LINKS = [
  { href: '/register/donor', label: 'Donate Food' },
  { href: '/register/welfare', label: 'Register Your Organization' },
  { href: '/available-food', label: 'Find Food' },
  { href: '/login', label: 'Sign In' },
  { href: '/register', label: 'Create an Account' },
  { href: '/contact', label: 'Contact Support' },
];

const TRUST_POINTS = [
  { icon: faShieldHalved, text: 'Verified welfare organizations' },
  { icon: faQrcode, text: 'One-time pickup codes' },
  { icon: faWandMagicSparkles, text: 'AI-assisted matching' },
];

function FooterLink({ href, children }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 text-sm text-emerald-50/75 transition hover:text-white"
    >
      <span className="h-px w-0 bg-mint transition-all duration-300 group-hover:w-3.5" aria-hidden="true" />
      {children}
    </Link>
  );
}

export default function PublicFooter() {
  const root = useRef(null);
  const config = SITE_CONFIG;
  const { contact, developer, footer } = config;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.fb-footer-col', {
          y: 28,
          opacity: 0,
          duration: 0.7,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: { trigger: root.current, start: 'top 85%' },
        });
        gsap.from('.fb-footer-sig', {
          y: 20,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.fb-footer-sig', start: 'top 90%' },
        });
        gsap.from('.fb-footer-bar', {
          y: 16,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.fb-footer-bar', start: 'top 95%' },
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  const signatureInner = (
    <span className="fb-footer-sig inline-flex flex-col items-center gap-1.5 text-center">
      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-50/60">
        <Icon icon={faStar} className="h-3 w-3 text-mint" />
        {developer.credit}
        <Icon icon={faStar} className="h-3 w-3 text-mint" />
      </span>
      <span className="relative font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
        {developer.name}
        <span className="absolute -bottom-1 left-0 h-0.5 w-full origin-left scale-x-0 bg-gradient-to-r from-mint via-emerald to-mint transition-transform duration-500 group-hover:scale-x-100" aria-hidden="true" />
      </span>
      <span className="text-sm font-semibold tracking-wide text-mint">{developer.role}</span>
      <span className="mt-1 text-xs font-medium italic text-emerald-50/70">{developer.tagline}</span>
    </span>
  );

  return (
    <footer ref={root} className="relative overflow-hidden bg-[#064E3B] text-emerald-50/80">
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{ backgroundImage: 'radial-gradient(rgba(232,247,239,0.16) 1px, transparent 1px)', backgroundSize: '26px 26px' }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -right-32 -top-40 h-96 w-96 rounded-full bg-emerald/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-fresh/15 blur-3xl" aria-hidden="true" />

      <div className="container-x relative">
        <div className="grid gap-12 py-14 sm:py-16 lg:grid-cols-[1.35fr_0.8fr_0.95fr_1.15fr] lg:gap-10">
          {/* Brand */}
          <div className="fb-footer-col min-w-0">
            <Link href="/" className="group inline-flex items-center gap-2.5 rounded-xl" aria-label="FoodBridge home">
              <LogoMark className="h-11 w-11 transition-transform duration-300 group-hover:-rotate-3" />
              <span className="font-display text-[22px] font-extrabold tracking-tight text-white">
                Food<span className="text-mint">Bridge</span>
              </span>
            </Link>
            <p className="mt-3 font-display text-sm font-bold uppercase tracking-[0.14em] text-mint">
              Rescue Food. Reduce Waste. Feed Hope.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed">
              FoodBridge connects surplus food from restaurants, caterers, hotels and households with verified welfare
              organizations across Karachi.
            </p>
            <ul className="mt-6 grid max-w-md gap-2.5 sm:grid-cols-2">
              {TRUST_POINTS.map((point) => (
                <li key={point.text} className="flex items-start gap-2 text-[13px] font-medium text-emerald-50/85">
                  <Icon icon={point.icon} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
                  {point.text}
                </li>
              ))}
            </ul>
            <p className="mt-6 max-w-sm rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs leading-relaxed text-emerald-50/65">
              FoodBridge does not certify food as safe. Receiving organizations inspect every donation before use.
            </p>
          </div>

          {/* Platform */}
          <nav className="fb-footer-col" aria-label="Platform">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">Platform</h3>
            <ul className="mt-5 space-y-3">
              {PLATFORM_LINKS.map((link) => (
                <li key={`${link.href}-${link.label}`}>
                  <FooterLink href={link.href}>{link.label}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* Get involved */}
          <nav className="fb-footer-col" aria-label="Get involved">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">Get Involved</h3>
            <ul className="mt-5 space-y-3">
              {ACTION_LINKS.map((link) => (
                <li key={`${link.href}-${link.label}`}>
                  <FooterLink href={link.href}>{link.label}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="fb-footer-col min-w-0">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">Contact</h3>
            <ul className="mt-5 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-mint">
                  <Icon icon={faEnvelope} className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-50/55">Email</span>
                  <a
                    href={`mailto:${contact.email}`}
                    className="mt-0.5 block break-words font-medium text-emerald-50/90 transition hover:text-white"
                  >
                    {contact.email}
                  </a>
                </span>
              </li>
              <li>
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-3 transition hover:border-emerald/40 hover:bg-white/[0.12]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/20 text-[#25D366] transition group-hover:bg-[#25D366] group-hover:text-white">
                    <Icon icon={faWhatsapp} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-50/55">WhatsApp</span>
                    <span className="mt-0.5 block break-words font-medium text-emerald-50/90 transition group-hover:text-white">
                      {contact.whatsappDisplay}
                    </span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={contact.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-3 transition hover:border-pink-300/40 hover:bg-white/[0.12]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white transition group-hover:scale-105">
                    <Icon icon={faInstagram} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-50/55">Instagram</span>
                    <span className="mt-0.5 block break-words font-medium text-emerald-50/90 transition group-hover:text-white">
                      {contact.instagramHandle}
                    </span>
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Developer signature */}
        <div className="border-t border-white/10 py-10">
          {developer.portfolioUrl ? (
            <a href={developer.portfolioUrl} target="_blank" rel="noopener noreferrer" className="group block">
              {signatureInner}
            </a>
          ) : (
            <div className="group block">{signatureInner}</div>
          )}
        </div>

        {/* Bottom bar */}
        <div className="fb-footer-bar flex flex-col items-center justify-between gap-3 border-t border-white/10 py-6 text-xs text-emerald-50/60 sm:flex-row">
          <p>© {footer.copyrightYear} FoodBridge. All rights reserved.</p>
          <p className="hidden md:block">{footer.bottomCenter}</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-end">
            <Link href="/privacy" className="transition hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition hover:text-white">
              Terms &amp; Conditions
            </Link>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-semibold text-emerald-50/80 transition hover:border-white/30 hover:text-white"
            >
              <Icon icon={faArrowUp} className="h-3 w-3" />
              Back to top
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
