import Link from 'next/link';
import { ArrowRight, Building2, UtensilsCrossed } from 'lucide-react';
import Logo from '@/components/ui/Logo';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Create an Account' };

export default function RegisterPage() {
  return (
    <div className="animate-fadeUp">
      <span className="eyebrow">Create your account</span>
      <h1 className="mt-2 font-display text-[30px] font-extrabold leading-tight text-ink">How will you use FoodBridge?</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">Choose the account type that fits you. You can only pick one role per account.</p>

      <div className="mt-6 space-y-4">
        <Link
          href="/register/donor"
          className="card group flex items-start gap-4 p-6 transition duration-300 hover:-translate-y-0.5 hover:border-emerald/40 hover:shadow-lift"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest text-white">
            <UtensilsCrossed className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-bold text-ink">I want to donate food</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">
              For restaurants, hotels, caterers, bakeries, grocery stores, event organizers and households.
            </span>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald">
              Register as a donor
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </span>
        </Link>

        <Link
          href="/register/welfare"
          className="card group flex items-start gap-4 p-6 transition duration-300 hover:-translate-y-0.5 hover:border-emerald/40 hover:shadow-lift"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald text-white">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-bold text-ink">I represent a welfare organization</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">
              For charities, community kitchens, trusts and relief teams that collect and distribute food. Requires admin verification.
            </span>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald">
              Register your organization
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </span>
        </Link>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href="/login" className="link">Sign in</Link>
      </p>
      <div className="mt-8 flex justify-center lg:hidden">
        <Logo />
      </div>
    </div>
  );
}
