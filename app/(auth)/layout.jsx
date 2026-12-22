import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, MapPin, QrCode, ShieldCheck } from 'lucide-react';
import Logo from '@/components/ui/Logo';

export const dynamic = 'force-dynamic';

const POINTS = [
  'Structured food safety checks before listing',
  'Verified organizations and private pickup addresses',
  'One-time pickup codes and full activity records',
];

const HIGHLIGHTS = [
  { icon: ShieldCheck, label: 'Verified organizations' },
  { icon: QrCode, label: 'Pickup codes' },
  { icon: MapPin, label: 'Across Karachi' },
];

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.02fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-forest-900 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0" aria-hidden="true">
          <Image
            src="/images/hero.jpg"
            alt=""
            fill
            priority
            sizes="52vw"
            className="object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-forest-900/95 via-forest/85 to-emerald-800/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-900/90 via-transparent to-forest-900/30" />
        </div>
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage: 'radial-gradient(rgba(221,245,232,0.9) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute -right-28 top-16 h-80 w-80 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-[#E5A000]/25 blur-3xl" aria-hidden="true" />

        <div className="relative p-10 xl:p-12">
          <Logo variant="light" href="/" />
        </div>

        <div className="relative px-10 pb-8 xl:px-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-mint backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-[#4FC98A]" aria-hidden="true" />
            Food rescue, made simple
          </span>
          <h2 className="mt-6 max-w-xl font-display text-[44px] font-extrabold leading-[1.05] tracking-tight text-white xl:text-[52px]">
            Rescue Food.
            <br />
            Reduce Waste.
            <br />
            <span className="text-mint">Feed Hope.</span>
          </h2>
          <p className="mt-5 max-w-lg text-[15.5px] leading-relaxed text-emerald-50/85">
            Join Karachi&apos;s food rescue network. Donors list surplus food in minutes. Verified welfare
            organizations collect it safely with a one-time pickup code.
          </p>

          <ul className="mt-8 space-y-3.5 text-[15px] font-medium">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-wrap gap-2.5">
            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[13px] font-semibold text-white backdrop-blur"
              >
                <Icon className="h-4 w-4 text-mint" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>

        <p className="relative px-10 pb-10 text-xs leading-relaxed text-emerald-50/60 xl:px-12">
          FoodBridge does not certify food as safe. Receiving organizations inspect every donation.
        </p>
      </aside>

      <main className="relative flex min-w-0 flex-col overflow-hidden">
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-72 w-72 rounded-full bg-mint/80 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-36 -left-28 h-72 w-72 rounded-full bg-emerald-100/70 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between px-5 py-5 sm:px-8">
          <Logo className="lg:hidden" />
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-line bg-white/80 px-3.5 py-2 text-sm font-semibold text-muted shadow-soft backdrop-blur transition hover:border-emerald/40 hover:text-forest"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
        <div className="relative flex flex-1 items-start justify-center px-5 pb-12 pt-2 sm:px-8 lg:items-center lg:py-10">
          <div className="w-full min-w-0 max-w-[520px]">{children}</div>
        </div>
      </main>
    </div>
  );
}
