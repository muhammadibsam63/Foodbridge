import { faArrowRight, faHandHoldingHeart, faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Reveal from '@/components/anim/Reveal';

// Shared closing call-to-action band for public pages.
export default function FinalCta({
  title = 'Have surplus food today? Turn it into hope tonight.',
  description = 'Join FoodBridge as a donor or register your welfare organization. It is free, and every pickup is verified.',
}) {
  return (
    <section className="bg-obsidian pb-16 pt-2 sm:pb-20">
      <div className="container-x">
        <Reveal className="relative overflow-hidden rounded-[32px] border border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 px-6 py-12 text-center shadow-lift sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{ backgroundImage: 'radial-gradient(rgba(244,240,231,0.16) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-emerald/50 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-28 -right-10 h-72 w-72 rounded-full bg-fresh/30 blur-3xl" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-50">
              <Icon icon={faHandHoldingHeart} className="h-3.5 w-3.5" />
              Rescue Food. Reduce Waste. Feed Hope.
            </span>
            <h2 className="mt-5 text-balance font-display text-3xl font-extrabold leading-tight text-white sm:text-[42px]">{title}</h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-emerald-50/85">{description}</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
              <Button href="/register/donor" size="lg" variant="white" className="w-full sm:w-auto">
                Donate Food
                <Icon icon={faArrowRight} className="h-4 w-4" />
              </Button>
              <Button
                href="/register/welfare"
                size="lg"
                variant="ghost"
                className="w-full border border-white/30 text-white hover:bg-white/10 sm:w-auto"
              >
                Register Organization
              </Button>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-emerald-50/90">
              <Icon icon={faShieldHalved} className="h-4 w-4" />
              Only admin-verified welfare organizations can request food.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
