import Link from 'next/link';
import {
  faArrowRight,
  faBuilding,
  faCamera,
  faChartLine,
  faHandHoldingHeart,
  faPaperPlane,
  faQrcode,
  faShieldHalved,
  faThumbsUp,
  faTruckFast,
  faUtensils,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Reveal from '@/components/anim/Reveal';
import { cn } from '@/utils/cn';
import SectionHeading from './SectionHeading';

const STEPS = [
  {
    icon: faUtensils,
    title: 'Donate',
    text: 'List surplus food with quantity, preparation time, storage and a pickup window. AI can draft the description for you to review.',
  },
  {
    icon: faPaperPlane,
    title: 'Connect',
    text: 'Only admin-verified welfare organizations can request. Matching ranks them by area, capacity and pickup history — you choose who collects.',
  },
  {
    icon: faThumbsUp,
    title: 'Rescue',
    text: 'Accept one request and the rest close automatically. Your exact address is shared only with the organization you accepted.',
  },
  {
    icon: faTruckFast,
    title: 'Deliver',
    text: 'Hand over with a one-time code or QR, collected by the organization or a volunteer rider. The pickup is confirmed exactly once.',
  },
  {
    icon: faChartLine,
    title: 'Impact',
    text: 'Distribution is recorded and every completed donation feeds the public impact and transparency numbers — counted, never invented.',
  },
];

// Bento rhythm on lg: two wide tiles on top, three below. First tile is the
// dark forest feature, last tile is mint — the middle three stay white.
const STEP_SPANS = ['sm:col-span-2 lg:col-span-3', 'sm:col-span-2 lg:col-span-3', 'lg:col-span-2', 'lg:col-span-2', 'sm:col-span-2 lg:col-span-2'];
const STEP_TILES = [
  'bg-white/15 text-white',
  'bg-gradient-to-br from-gold to-fresh text-white shadow-gold',
  'bg-mint text-gold-deep',
  'bg-gradient-to-br from-forest to-gold text-white shadow-lift',
  'bg-graphite text-gold-deep shadow-soft',
];

const DONOR_STEPS = [
  { icon: faCamera, title: 'List with a photo', text: 'Food type, quantity, timing and storage in minutes.' },
  { icon: faWandMagicSparkles, title: 'Safety details checked', text: 'Timing and storage rules run before anything is listed.' },
  { icon: faThumbsUp, title: 'Approve one request', text: 'Your exact address stays private until you accept.' },
  { icon: faQrcode, title: 'Verified handover', text: 'One-time code or QR confirms the pickup.' },
];

const ORG_STEPS = [
  { icon: faShieldHalved, title: 'Get verified', text: 'Admin reviews your registration before you can request.' },
  { icon: faPaperPlane, title: 'Browse and request', text: 'Live donations with approximate pickup areas.' },
  { icon: faHandHoldingHeart, title: 'Collect the food', text: 'Exact address is shared with your organization only.' },
  { icon: faBuilding, title: 'Record distribution', text: 'Close the loop with clear records for your reports.' },
];

function AudienceCard({ dark = false, title, subtitle, steps, cta }) {
  return (
    <Reveal
      className={cn(
        'relative overflow-hidden rounded-[28px] p-6 transition duration-300 hover:-translate-y-1 sm:p-8',
        dark
          ? 'border border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 text-white shadow-lift'
          : 'border border-line bg-graphite shadow-card hover:border-gold/35 hover:shadow-lift'
      )}
    >
      {dark ? (
        <>
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-fresh/25 blur-3xl" aria-hidden="true" />
        </>
      ) : (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-forest via-gold to-fresh" aria-hidden="true" />
      )}
      <div className="relative">
        <h3 className={cn('font-display text-[22px] font-extrabold tracking-tight', dark ? 'text-white' : 'text-ivory')}>{title}</h3>
        <p className={cn('mt-1 text-sm', dark ? 'text-emerald-50/75' : 'text-muted')}>{subtitle}</p>
        <ol className="mt-7 space-y-5">
          {steps.map((step, index) => (
            <li key={step.title} className="relative flex gap-3.5">
              {index < steps.length - 1 ? (
                <span
                  className={cn('absolute left-[17px] top-10 h-[calc(100%-24px)] w-px', dark ? 'bg-white/15' : 'bg-line')}
                  aria-hidden="true"
                />
              ) : null}
              <span
                className={cn(
                  'num relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold',
                  dark ? 'border border-white/20 bg-white/10 text-mint' : 'border border-gold/25 bg-mint text-gold-deep'
                )}
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <h4 className={cn('flex items-center gap-2 text-[15px] font-bold', dark ? 'text-white' : 'text-ivory')}>
                  <Icon icon={step.icon} className={cn('h-4 w-4 shrink-0', dark ? 'text-mint' : 'text-gold')} />
                  {step.title}
                </h4>
                <p className={cn('mt-0.5 text-sm leading-relaxed', dark ? 'text-emerald-50/75' : 'text-muted')}>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8">{cta}</div>
      </div>
    </Reveal>
  );
}

export default function HowItWorks({ showAudience = true, heading = true }) {
  return (
    <section id="how-it-works" className="section relative scroll-mt-24 overflow-hidden bg-graphite">
      <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-mint blur-3xl" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage: 'radial-gradient(rgba(18,134,90,0.10) 1px, transparent 1.5px)',
          backgroundSize: '28px 28px',
          maskImage: 'linear-gradient(180deg, black, transparent 55%)',
          WebkitMaskImage: 'linear-gradient(180deg, black, transparent 55%)',
        }}
        aria-hidden="true"
      />
      <div className="container-x relative">
        {heading ? (
          <SectionHeading
            align="center"
            eyebrow="How FoodBridge Works"
            title="From surplus tray to shared table, in five clear steps."
            description="One transparent workflow connects donors, verified welfare organizations, volunteers and the people they serve."
          />
        ) : null}

        <Reveal stagger className="relative mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {STEPS.map((step, index) => {
            const featured = index === 0;
            const mintTile = index === STEPS.length - 1;
            return (
              <article
                key={step.title}
                className={cn(
                  'group relative overflow-hidden rounded-[26px] p-6 transition duration-300 hover:-translate-y-1 sm:p-7',
                  STEP_SPANS[index],
                  featured
                    ? 'border border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 text-white shadow-lift'
                    : mintTile
                      ? 'border border-emerald-100 bg-gradient-to-br from-mint to-graphite shadow-card hover:shadow-lift'
                      : 'border border-line bg-graphite shadow-card hover:border-gold/35 hover:shadow-lift'
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none absolute -right-1 -top-5 select-none font-display text-[96px] font-extrabold leading-none',
                    featured ? 'text-white/[0.08]' : 'text-mint'
                  )}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={cn(
                        'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105',
                        STEP_TILES[index]
                      )}
                    >
                      <Icon icon={step.icon} className="h-5 w-5" />
                    </span>
                    <p
                      className={cn(
                        'num font-display text-[13px] font-extrabold tracking-[0.3em]',
                        featured ? 'text-mint' : 'text-gold'
                      )}
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </p>
                  </div>
                  <h3
                    className={cn(
                      'mt-5 font-display font-extrabold tracking-tight',
                      index < 2 ? 'text-[22px]' : 'text-lg',
                      featured ? 'text-white' : 'text-ivory'
                    )}
                  >
                    {step.title}
                  </h3>
                  <p
                    className={cn(
                      'mt-2 text-sm leading-relaxed',
                      index < 2 && 'max-w-md text-[15px]',
                      featured ? 'text-emerald-50/85' : 'text-muted'
                    )}
                  >
                    {step.text}
                  </p>
                  <div className="mt-6 flex items-center gap-3" aria-hidden="true">
                    <span className={cn('h-1 flex-1 overflow-hidden rounded-full', featured ? 'bg-white/15' : 'bg-mint')}>
                      <span
                        className={cn('block h-full rounded-full', featured ? 'bg-mint' : 'bg-gradient-to-r from-forest to-fresh')}
                        style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
                      />
                    </span>
                    {index < STEPS.length - 1 ? (
                      <Icon icon={faArrowRight} className={cn('h-4 w-4 shrink-0', featured ? 'text-mint' : 'text-gold/60')} />
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </Reveal>

        {showAudience ? (
          <>
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <AudienceCard
                title="For donors"
                subtitle="Restaurants, hotels, caterers, bakeries and households"
                steps={DONOR_STEPS}
                cta={
                  <Button href="/register/donor" className="rounded-full">
                    Start donating
                    <Icon icon={faArrowRight} className="h-4 w-4" />
                  </Button>
                }
              />
              <AudienceCard
                dark
                title="For welfare organizations"
                subtitle="Verified charities, community kitchens and relief teams"
                steps={ORG_STEPS}
                cta={
                  <Button href="/register/welfare" className="rounded-full">
                    Register your organization
                    <Icon icon={faArrowRight} className="h-4 w-4" />
                  </Button>
                }
              />
            </div>
            <p className="mt-8 text-center text-sm text-muted">
              Want the full walkthrough, safety rules and pickup process?{' '}
              <Link href="/how-it-works" className="link">
                Read How It Works
              </Link>
            </p>
          </>
        ) : null}
      </div>
    </section>
  );
}
