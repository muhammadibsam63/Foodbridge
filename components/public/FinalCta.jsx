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
        <Reveal className="fb-shine relative overflow-hidden rounded-[36px] border border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 px-6 py-14 text-center shadow-lift sm:px-12 sm:py-20">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.15) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-emerald/50 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-28 -right-10 h-72 w-72 rounded-full bg-fresh/30 blur-3xl" aria-hidden="true" />
          {/* Concentric arch rings echoing the hero composition */}
          <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full border border-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-36 -left-16 h-72 w-72 rounded-full border border-white/10" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-50 backdrop-blur">
              <Icon icon={faHandHoldingHeart} className="h-3.5 w-3.5 text-mint" />
              Rescue Food. Reduce Waste. Feed Hope.
            </span>
            <h2 className="mt-6 text-balance font-display text-[34px] font-extrabold leading-[1.05] tracking-tight text-white sm:text-[48px]">
              {title}
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-emerald-50/85 sm:text-[17px]">{description}</p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
              <Button href="/register/donor" size="lg" variant="white" className="h-[54px] w-full rounded-full border border-white/25 px-8 transition duration-300 hover:-translate-y-0.5 sm:w-auto">
                Donate Food
                <Icon icon={faArrowRight} className="h-4 w-4" />
              </Button>
              <Button
                href="/register/welfare"
                size="lg"
                variant="ghost"
                className="h-[54px] w-full rounded-full border border-white/35 px-8 text-white transition duration-300 hover:-translate-y-0.5 hover:bg-white/10 sm:w-auto"
              >
                Register Organization
              </Button>
            </div>
            <p className="mt-7 inline-flex items-center gap-2 text-[13px] font-medium text-emerald-50/90">
              <Icon icon={faShieldHalved} className="h-4 w-4 text-mint" />
              Only admin-verified welfare organizations can request food.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
