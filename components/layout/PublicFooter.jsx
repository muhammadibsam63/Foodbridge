import Link from 'next/link';
import {
  faArrowUp,
  faClock,
  faEnvelope,
  faHandHoldingHeart,
  faLocationDot,
  faPhone,
  faQrcode,
  faShieldHalved,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { LogoMark } from '@/components/ui/Logo';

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
  { icon: faShieldHalved, text: 'Admin-verified welfare organizations' },
  { icon: faQrcode, text: 'One-time pickup codes and QR' },
  { icon: faWandMagicSparkles, text: 'AI-assisted, human-approved' },
  { icon: faHandHoldingHeart, text: 'Free for donors and organizations' },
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

export default function PublicFooter({ settings }) {
  const contact = settings || {};
  const contactRows = [
    contact.contactEmail
      ? { icon: faEnvelope, label: 'Email', value: contact.contactEmail, href: `mailto:${contact.contactEmail}` }
      : null,
    contact.contactPhone
      ? { icon: faPhone, label: 'Phone', value: contact.contactPhone, href: `tel:${String(contact.contactPhone).replace(/[^+\d]/g, '')}` }
      : null,
    contact.officeAddress ? { icon: faLocationDot, label: 'Office', value: contact.officeAddress } : null,
    contact.supportHours ? { icon: faClock, label: 'Support hours', value: contact.supportHours } : null,
  ].filter(Boolean);

  return (
    <footer className="relative overflow-hidden bg-forest-900 text-emerald-50/80">
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{ backgroundImage: 'radial-gradient(rgba(232,247,239,0.14) 1px, transparent 1px)', backgroundSize: '26px 26px' }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -right-32 -top-40 h-96 w-96 rounded-full bg-emerald/25 blur-3xl" aria-hidden="true" />
      <p
        className="pointer-events-none absolute -bottom-7 left-0 select-none whitespace-nowrap font-display text-[19vw] font-extrabold leading-none tracking-tight text-white/[0.035] lg:text-[220px]"
        aria-hidden="true"
      >
        FoodBridge
      </p>

      <div className="container-x relative">
        <div className="grid gap-12 py-14 sm:py-16 lg:grid-cols-[1.35fr_0.8fr_0.95fr_1.15fr] lg:gap-10">
          <div className="min-w-0">
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-xl" aria-label="FoodBridge home">
              <LogoMark className="h-11 w-11" />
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

          <nav aria-label="Platform">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">Platform</h3>
            <ul className="mt-5 space-y-3">
              {PLATFORM_LINKS.map((link) => (
                <li key={`${link.href}-${link.label}`}>
                  <FooterLink href={link.href}>{link.label}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Get involved">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">Get Involved</h3>
            <ul className="mt-5 space-y-3">
              {ACTION_LINKS.map((link) => (
                <li key={`${link.href}-${link.label}`}>
                  <FooterLink href={link.href}>{link.label}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">Contact</h3>
            <ul className="mt-5 space-y-4 text-sm">
              {contactRows.map((row) => (
                <li key={row.label} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-mint">
                    <Icon icon={row.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-50/55">{row.label}</span>
                    {row.href ? (
                      <a href={row.href} className="mt-0.5 block break-words font-medium text-emerald-50/90 transition hover:text-white">
                        {row.value}
                      </a>
                    ) : (
                      <span className="mt-0.5 block break-words font-medium text-emerald-50/90">{row.value}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href="/contact"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-forest shadow-soft transition hover:bg-mint active:scale-[0.98]"
            >
              <Icon icon={faEnvelope} className="h-4 w-4" />
              Send us a message
            </Link>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-6 text-xs text-emerald-50/60 sm:flex-row">
          <p>© {new Date().getFullYear()} FoodBridge. Built for Karachi, Pakistan.</p>
          <p className="hidden md:block">Good food deserves a better destination.</p>
          <a
            href="#top"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-semibold text-emerald-50/80 transition hover:border-white/30 hover:text-white"
          >
            <Icon icon={faArrowUp} className="h-3 w-3" />
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
