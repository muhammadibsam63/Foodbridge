import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import Logo from '@/components/ui/Logo';

export const dynamic = 'force-dynamic';

const POINTS = [
  'Structured food safety checks before listing',
  'Verified organizations and private pickup addresses',
  'One-time pickup codes and full activity records',
];

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-forest p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-emerald/30 blur-3xl" aria-hidden="true" />

        <Logo variant="light" href="/" className="relative" />

        <div className="relative">
          <h2 className="max-w-md font-display text-4xl font-extrabold leading-tight text-white">
            Rescue Food. Reduce Waste. Feed Hope.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-emerald-50/80">
            Join Karachi&apos;s food rescue network. Donors list surplus food in minutes. Verified welfare organizations
            collect it with a one-time pickup code.
          </p>
          <ul className="mt-7 space-y-3 text-sm">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mint" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
          <div className="relative mt-8 overflow-hidden rounded-2xl border border-white/10">
            <div className="relative aspect-[16/9]">
              <Image src="/images/hero.jpg" alt="Volunteers packing surplus food for distribution" fill sizes="40vw" className="object-cover opacity-90" />
            </div>
          </div>
        </div>

        <p className="relative text-xs text-emerald-50/60">
          FoodBridge does not certify food as safe. Receiving organizations inspect every donation.
        </p>
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <Logo className="lg:hidden" />
          <Link href="/" className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-forest">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-start justify-center px-5 pb-12 sm:px-8 lg:items-center">
          <div className="w-full max-w-[480px]">{children}</div>
        </div>
      </main>
    </div>
  );
}
