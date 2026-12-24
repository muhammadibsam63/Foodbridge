import Link from 'next/link';
import { faInstagram, faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { faArrowRight, faArrowUpRightFromSquare, faEnvelope } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { LogoMark } from '@/components/ui/Logo';
import BackToTopButton from '@/components/layout/BackToTopButton';
import { ApkDownloadButton, InstallButton } from '@/components/pwa/InstallApp';
import Reveal from '@/components/anim/Reveal';
import { isPublicDemoMode } from '@/lib/demoMode';

const PLATFORM_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/available-food', label: 'Available Food' },
  { href: '/impact', label: 'Impact' },
  { href: '/transparency', label: 'Transparency' },
  { href: '/#faq', label: 'FAQ' },
  // Demo Guide link appears only in the demo environment.
  ...(isPublicDemoMode() ? [{ href: '/demo-guide', label: 'Demo Guide' }] : []),
];

const GET_INVOLVED_LINKS = [
  { href: '/register/donor', label: 'Donate Food' },
  { href: '/register/donor', label: 'Register as Donor' },
  { href: '/register/welfare', label: 'Register Organization' },
  { href: '/register/volunteer', label: 'Volunteer' },
  { href: '/available-food', label: 'Find Food' },
  { href: '/login', label: 'Login' },
];

const CONTACT_LINKS = [
  {
    icon: faEnvelope,
    label: 'Email',
    value: 'muhammadibsam63@gmail.com',
    href: 'mailto:muhammadibsam63@gmail.com',
    external: false,
  },
  {
    icon: faWhatsapp,
    label: 'WhatsApp',
    value: '+92 322 8742404',
    href: 'https://wa.me/923228742404',
    external: true,
  },
  {
    icon: faInstagram,
    label: 'Instagram',
    value: '@muhammad_ibsam_09',
    href: 'https://www.instagram.com/muhammad_ibsam_09/',
    external: true,
  },
];

const SOCIAL_LINKS = [
  { icon: faWhatsapp, label: 'FoodBridge on WhatsApp', href: 'https://wa.me/923228742404', external: true },
  { icon: faInstagram, label: 'FoodBridge on Instagram', href: 'https://www.instagram.com/muhammad_ibsam_09/', external: true },
  { icon: faEnvelope, label: 'Email FoodBridge', href: 'mailto:muhammadibsam63@gmail.com', external: false },
];

const BOTTOM_LINKS = [
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Service' },
  { href: '/contact', label: 'Contact' },
];

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

function FooterHeading({ children }) {
  return (
    <h3 className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.28em] text-white/90">
      <span className="h-px w-6 bg-gold" aria-hidden="true" />
      {children}
    </h3>
  );
}

function FooterLink({ href, children }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1.5 rounded-md py-1 text-sm text-emerald-50/70 transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:translate-x-[3px] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 motion-reduce:transition-none motion-reduce:hover:translate-x-0"
    >
      {children}
      <Icon
        icon={faArrowRight}
        className="h-2.5 w-2.5 -translate-x-1 text-fresh opacity-0 transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:transition-none"
      />
    </Link>
  );
}

function FooterNav({ label, links }) {
  return (
    <nav aria-label={label} className="min-w-0">
      <FooterHeading>{label}</FooterHeading>
      <ul className="mt-5 space-y-2">
        {links.map((link) => (
          <li key={`${link.href}-${link.label}`}>
            <FooterLink href={link.href}>{link.label}</FooterLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-forest-900 bg-forest-900 text-emerald-50/80">
      {/* Restrained forest wash, soft noise, one quiet glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#064A35_0%,#04382A_55%,#03291E_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{ backgroundImage: NOISE }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fresh/40 to-transparent"
        aria-hidden="true"
      />

      {/* Editorial background typography — present, never competing */}
      <p
        className="pointer-events-none absolute -bottom-[0.32em] left-1/2 w-full -translate-x-1/2 select-none whitespace-nowrap text-center font-display text-[19vw] font-extrabold leading-none tracking-[-0.03em] text-white/[0.035] [mask-image:linear-gradient(180deg,black_30%,transparent_92%)] lg:text-[240px]"
        aria-hidden="true"
      >
        FoodBridge
      </p>

      <div className="container-x relative">
        {/* ── CTA ─────────────────────────────────────────────── */}
        <Reveal>
          <div className="relative mt-14 overflow-hidden rounded-[26px] border border-white/[0.09] bg-white/[0.03] px-6 py-10 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm sm:mt-16 sm:px-10 sm:py-12 lg:mt-20">
            <div
              className="pointer-events-none absolute left-1/2 top-0 h-64 w-[42rem] max-w-none -translate-x-1/2 -translate-y-1/2 rounded-full bg-fresh/[0.13] blur-3xl"
              aria-hidden="true"
            />
            <div className="relative mx-auto max-w-2xl">
              <p className="flex items-center justify-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.3em] text-emerald-50/80">
                <span className="h-1.5 w-1.5 rounded-full bg-fresh shadow-[0_0_10px_2px_rgba(18,134,90,0.6)]" aria-hidden="true" />
                Join the rescue network
              </p>
              <h2 className="mt-4 font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[44px]">
                Turn Surplus Into <span className="text-fresh">Impact.</span>
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-emerald-50/70">
                One simple donation can turn wasted food into hope for someone who needs it.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/register/donor"
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-bold text-obsidian shadow-gold transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-gold-soft hover:shadow-[0_18px_36px_-12px_rgba(18,134,90,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto"
                >
                  Donate Food
                  <Icon icon={faArrowRight} className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
                </Link>
                <Link
                  href="/available-food"
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-7 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-gold/40 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto"
                >
                  Find Food
                  <Icon icon={faArrowRight} className="h-3.5 w-3.5 text-emerald-50 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
                </Link>
              </div>
              <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
                <InstallButton className="w-full justify-center rounded-full sm:w-auto" />
                <ApkDownloadButton className="w-full rounded-full sm:w-auto" />
              </div>
            </div>
          </div>
        </Reveal>

        {/* ── Main columns ────────────────────────────────────── */}
        <Reveal stagger y={18} className="grid gap-x-10 gap-y-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.7fr_0.85fr_1.2fr] lg:py-16">
          {/* Brand */}
          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              className="group inline-flex items-center gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
              aria-label="FoodBridge home"
            >
              <span className="rounded-2xl ring-1 ring-white/15 transition duration-300 group-hover:ring-gold/40 motion-reduce:transition-none">
                <LogoMark className="h-12 w-12 transition-transform duration-300 group-hover:-rotate-3 motion-reduce:transition-none motion-reduce:group-hover:rotate-0" />
              </span>
              <span className="font-display text-2xl font-extrabold tracking-tight text-white">
                Food<span className="text-fresh">Bridge</span>
              </span>
            </Link>

            <p className="mt-6 font-display text-[13px] font-bold uppercase leading-[1.7] tracking-[0.22em] text-emerald-50">
              Rescue Food.
              <br />
              Reduce Waste.
              <br />
              Feed Hope.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-50/65">
              Connecting surplus food with verified welfare organizations to reduce food waste and support communities
              across Karachi.
            </p>

            <ul className="mt-7 flex items-center gap-3" aria-label="FoodBridge social links">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    {...(social.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    aria-label={social.label}
                    className="group flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-emerald-50 backdrop-blur-sm transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-fresh/50 hover:bg-white/[0.08] hover:shadow-[0_0_18px_-2px_rgba(18,134,90,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <Icon icon={social.icon} className="h-[18px] w-[18px] transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                  </a>
                </li>
              ))}
            </ul>

          </div>

          <FooterNav label="Platform" links={PLATFORM_LINKS} />
          <FooterNav label="Get Involved" links={GET_INVOLVED_LINKS} />

          {/* Contact */}
          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <FooterHeading>Contact</FooterHeading>
            <ul className="mt-5 space-y-3">
              {CONTACT_LINKS.map((contact) => (
                <li key={contact.label}>
                  <a
                    href={contact.href}
                    {...(contact.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="group flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3.5 backdrop-blur-sm transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-fresh/45 hover:bg-white/[0.065] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint/[0.08] text-emerald-50 ring-1 ring-white/10 transition-all duration-300 group-hover:scale-105 group-hover:text-white group-hover:shadow-[0_0_16px_-2px_rgba(18,134,90,0.7)] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                      <Icon icon={contact.icon} className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-50/50">
                        {contact.label}
                      </span>
                      <span className="mt-0.5 block break-all text-[13px] font-semibold leading-snug tracking-[-0.01em] text-emerald-50/95 transition group-hover:text-white">
                        {contact.value}
                      </span>
                    </span>
                    <Icon
                      icon={faArrowUpRightFromSquare}
                      className="h-3 w-3 shrink-0 text-emerald-50/30 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-50 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* ── Developer signature ─────────────────────────────── */}
        <Reveal y={16}>
          <div className="flex flex-col gap-6 border-t border-white/[0.08] py-9 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.34em] text-emerald-50/50">
                <span className="h-px w-6 bg-gold" aria-hidden="true" />
                Crafted with passion by
              </p>
              <p className="mt-2.5 font-display text-[34px] font-extrabold leading-none tracking-[0.04em] text-white sm:text-4xl">
                MD. <span className="text-fresh">IBSAM</span>
              </p>
              <p className="mt-2.5 text-[13px] font-medium tracking-wide text-emerald-50/70">
                Full-Stack Developer <span className="mx-1 text-fresh" aria-hidden="true">|</span> IBSAM® TECH
              </p>
              <p className="mt-1.5 font-serif text-[15px] italic text-emerald-50/55">
                “Turning Ideas Into Digital Experiences.”
              </p>
            </div>
            <a
              href="https://wa.me/923228742404"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex shrink-0 items-center justify-center gap-2.5 self-start rounded-full border border-fresh/35 bg-fresh/[0.1] px-6 py-3 text-sm font-bold text-emerald-50 backdrop-blur-sm transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-fresh/60 hover:bg-fresh/[0.18] hover:text-white hover:shadow-[0_12px_28px_-12px_rgba(18,134,90,0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:self-auto"
            >
              <Icon icon={faWhatsapp} className="h-[18px] w-[18px] transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
              Chat on WhatsApp
              <Icon icon={faArrowUpRightFromSquare} className="h-3 w-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </a>
          </div>
        </Reveal>

        {/* ── Bottom bar ──────────────────────────────────────── */}
        <div className="relative flex flex-col items-center gap-4 border-t border-white/[0.08] py-7 text-center text-xs text-emerald-50/55 md:flex-row md:justify-between md:text-left">
          <p>
            © {year} <span className="font-semibold text-emerald-50/85">FoodBridge</span>. All Rights Reserved.
          </p>

          <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {BOTTOM_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md py-0.5 font-medium transition duration-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 motion-reduce:transition-none"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <BackToTopButton />
        </div>
      </div>
    </footer>
  );
}
