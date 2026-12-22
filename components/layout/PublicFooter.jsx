import Link from 'next/link';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { LogoMark } from '@/components/ui/Logo';

const PLATFORM_LINKS = [
  { href: '/available-food', label: 'Available Food' },
  { href: '/impact', label: 'Impact' },
  { href: '/about', label: 'About Us' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/#faq', label: 'FAQ' },
];

const ACTION_LINKS = [
  { href: '/register/donor', label: 'Donate Food' },
  { href: '/register/welfare', label: 'Register Your Organization' },
  { href: '/available-food', label: 'Find Food' },
  { href: '/login', label: 'Sign In' },
  { href: '/contact', label: 'Contact Support' },
];

export default function PublicFooter({ settings }) {
  const contact = settings || {};
  return (
    <footer className="bg-forest-900 text-emerald-50/80">
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label="FoodBridge home">
            <LogoMark className="h-10 w-10" />
            <span className="font-display text-xl font-extrabold tracking-tight text-white">
              Food<span className="text-mint">Bridge</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            FoodBridge connects surplus food from restaurants, caterers, hotels and households with verified welfare
            organizations across Karachi. Rescue Food. Reduce Waste. Feed Hope.
          </p>
          <p className="mt-4 text-xs leading-relaxed text-emerald-50/60">
            FoodBridge does not certify food as safe. Receiving organizations inspect every donation before use.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Platform</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {PLATFORM_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Get Involved</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {ACTION_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-mint" aria-hidden="true" />
              <span>{contact.contactEmail}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-mint" aria-hidden="true" />
              <span>{contact.contactPhone}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-mint" aria-hidden="true" />
              <span>{contact.officeAddress}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-mint" aria-hidden="true" />
              <span>{contact.supportHours}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-emerald-50/60 sm:flex-row">
          <p>© {new Date().getFullYear()} FoodBridge. Built for Karachi, Pakistan.</p>
          <p>Rescue Food. Reduce Waste. Feed Hope.</p>
        </div>
      </div>
    </footer>
  );
}
