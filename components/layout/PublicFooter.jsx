import Link from 'next/link';
import { faInstagram, faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { faArrowUpRightFromSquare, faEnvelope, faStar } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { LogoMark } from '@/components/ui/Logo';
import { SITE_CONFIG } from '@/lib/siteConfig';

const PLATFORM_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/available-food', label: 'Available Food' },
  { href: '/impact', label: 'Impact' },
  { href: '/#faq', label: 'FAQ' },
];

const GET_INVOLVED_LINKS = [
  { href: '/register/donor', label: 'Donate Food' },
  { href: '/register/donor', label: 'Register as Donor' },
  { href: '/register/welfare', label: 'Register Organization' },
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
  {
    icon: faWhatsapp,
    label: 'FoodBridge on WhatsApp',
    href: 'https://wa.me/923228742404',
    external: true,
  },
  {
    icon: faInstagram,
    label: 'FoodBridge on Instagram',
    href: 'https://www.instagram.com/muhammad_ibsam_09/',
    external: true,
  },
  {
    icon: faEnvelope,
    label: 'Email FoodBridge',
    href: 'mailto:muhammadibsam63@gmail.com',
    external: false,
  },
];

function FooterHeading({ children }) {
  return (
    <h3 className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.22em] text-white">
      <span className="h-1.5 w-1.5 rounded-full bg-fresh shadow-[0_0_0_4px_rgba(32,166,106,0.18)]" aria-hidden="true" />
      {children}
    </h3>
  );
}

function FooterLink({ href, children }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 rounded-md py-0.5 text-sm text-emerald-50/75 transition duration-300 hover:translate-x-1 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint/70 motion-reduce:transition-none motion-reduce:hover:translate-x-0"
    >
      <span
        className="h-px w-0 shrink-0 bg-gradient-to-r from-fresh to-mint transition-all duration-300 group-hover:w-4 motion-reduce:transition-none"
        aria-hidden="true"
      />
      {children}
    </Link>
  );
}

function FooterNav({ label, links }) {
  return (
    <nav aria-label={label}>
      <FooterHeading>{label}</FooterHeading>
      <ul className="mt-6 space-y-3">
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
  const { developer } = SITE_CONFIG;

  return (
    <footer className="relative overflow-hidden bg-forest-900 text-emerald-50/80">
      {/* Deep forest-green wash, dot texture and soft glows */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(32,166,106,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(18,134,90,0.18),transparent_50%),linear-gradient(180deg,#064C36_0%,#04382A_55%,#03291E_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-25 [mask-image:linear-gradient(180deg,black,transparent_75%)]"
        style={{
          backgroundImage: 'radial-gradient(rgba(232,247,239,0.16) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -right-32 -top-40 h-96 w-96 rounded-full bg-emerald/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-48 -left-32 h-96 w-96 rounded-full bg-fresh/10 blur-3xl" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-mint/50 to-transparent"
        aria-hidden="true"
      />

      {/* Subtle background typography */}
      <p
        className="pointer-events-none absolute -bottom-6 left-1/2 w-full -translate-x-1/2 select-none whitespace-nowrap text-center font-display text-[17.5vw] font-extrabold leading-none tracking-tight text-white/[0.04] lg:-bottom-10 lg:text-[215px]"
        aria-hidden="true"
      >
        FoodBridge
      </p>

      <div className="container-x relative">
        <div className="grid gap-12 py-14 sm:grid-cols-2 sm:py-16 lg:grid-cols-[1.4fr_0.75fr_0.9fr_1.25fr] lg:gap-10 lg:py-20">
          {/* Brand */}
          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              className="group inline-flex items-center gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint/70"
              aria-label="FoodBridge home"
            >
              <span className="rounded-2xl ring-1 ring-white/15 transition duration-300 group-hover:ring-mint/40 motion-reduce:transition-none">
                <LogoMark className="h-12 w-12 transition-transform duration-300 group-hover:-rotate-3 motion-reduce:transition-none motion-reduce:group-hover:rotate-0" />
              </span>
              <span className="font-display text-2xl font-extrabold tracking-tight text-white">
                Food<span className="text-mint">Bridge</span>
              </span>
            </Link>

            <p className="mt-5 font-display text-[13px] font-bold uppercase tracking-[0.16em] text-mint">
              Rescue Food. Reduce Waste. Feed Hope.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-50/75">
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
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-mint transition duration-300 hover:-translate-y-1 hover:border-mint/50 hover:bg-mint hover:text-forest-900 hover:shadow-[0_10px_24px_-10px_rgba(32,166,106,0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint/70 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <Icon icon={social.icon} className="h-[18px] w-[18px]" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <FooterNav label="Platform" links={PLATFORM_LINKS} />
          <FooterNav label="Get Involved" links={GET_INVOLVED_LINKS} />

          {/* Contact */}
          <div className="min-w-0">
            <FooterHeading>Contact</FooterHeading>
            <ul className="mt-6 space-y-3">
              {CONTACT_LINKS.map((contact) => (
                <li key={contact.label}>
                  <a
                    href={contact.href}
                    {...(contact.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 transition duration-300 hover:-translate-y-0.5 hover:border-mint/35 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint/70 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint/10 text-mint ring-1 ring-mint/15 transition duration-300 group-hover:scale-105 group-hover:bg-mint group-hover:text-forest-900 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                      <Icon icon={contact.icon} className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-50/55">
                        {contact.label}
                      </span>
                      <span className="mt-0.5 block break-all text-sm font-semibold text-emerald-50/95 transition group-hover:text-white">
                        {contact.value}
                      </span>
                    </span>
                    <Icon
                      icon={faArrowUpRightFromSquare}
                      className="h-3 w-3 shrink-0 text-emerald-50/35 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-mint motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
                    />
                  </a>
                </li>
              ))}
            </ul>

            {/* Developer credit */}
            <div className="mt-6 border-t border-white/10 pt-6">
              {developer.portfolioUrl ? (
                <a
                  href={developer.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block"
                >
                  <span className="inline-flex w-full flex-col items-center gap-1.5 text-center">
                    <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-50/60">
                      {developer.credit.toUpperCase()}
                      <Icon icon={faStar} className="h-3 w-3 text-mint" />
                    </span>
                    <span className="relative font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {developer.name}
                      <span className="absolute -bottom-1 left-0 h-0.5 w-full origin-left scale-x-0 bg-gradient-to-r from-mint via-emerald to-mint transition-transform duration-500 group-hover:scale-x-100" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold tracking-wide text-mint">{developer.role}</span>
                    <span className="mt-1 text-xs font-medium italic text-emerald-50/70">{developer.tagline}</span>
                  </span>
                </a>
              ) : (
                <div className="group block">
                  <span className="inline-flex w-full flex-col items-center gap-1.5 text-center">
                    <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-50/60">
                      {developer.credit.toUpperCase()}
                      <Icon icon={faStar} className="h-3 w-3 text-mint" />
                    </span>
                    <span className="relative font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {developer.name}
                    </span>
                    <span className="text-sm font-semibold tracking-wide text-mint">{developer.role}</span>
                    <span className="mt-1 text-xs font-medium italic text-emerald-50/70">{developer.tagline}</span>
                  </span>
                </div>
              )}
            </div>

            <a
              href="https://wa.me/923228742404"
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-4 inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-fresh px-5 py-3.5 text-sm font-bold text-white shadow-[0_16px_32px_-14px_rgba(32,166,106,0.9)] transition duration-300 hover:-translate-y-0.5 hover:bg-emerald-500 hover:shadow-[0_20px_36px_-14px_rgba(32,166,106,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint focus-visible:ring-offset-2 focus-visible:ring-offset-forest-900 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto"
            >
              <Icon
                icon={faWhatsapp}
                className="h-5 w-5 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              Chat on WhatsApp
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
}
