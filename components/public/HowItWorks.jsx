import Link from 'next/link';
import {
  faArrowRight,
  faBuilding,
  faCamera,
  faCircleCheck,
  faHandHoldingHeart,
  faPaperPlane,
  faQrcode,
  faShieldHalved,
  faThumbsUp,
  faUtensils,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Reveal from '@/components/anim/Reveal';
import SectionHeading from './SectionHeading';

const STEPS = [
  {
    icon: faUtensils,
    title: 'List your surplus food',
    text: 'Add the food type, quantity, preparation time, pickup window and storage. AI can draft the description for you to review.',
  },
  {
    icon: faHandHoldingHeart,
    title: 'A verified organization requests it',
    text: 'Only admin-verified welfare organizations can request. Smart matching ranks them by area, capacity and pickup history. You choose who collects.',
  },
  {
    icon: faQrcode,
    title: 'Hand over with a pickup code',
    text: 'Mark the donation ready and share the one-time code or QR. The pickup is confirmed once, then distribution is recorded.',
  },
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
      className={
        dark
          ? 'relative overflow-hidden rounded-3xl bg-forest p-6 text-white shadow-lift sm:p-8'
          : 'card card-hover p-6 sm:p-8'
      }
    >
      {dark ? (
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
      ) : null}
      <div className="relative">
        <h3 className={`font-display text-xl font-extrabold ${dark ? 'text-white' : 'text-ink'}`}>{title}</h3>
        <p className={`mt-1 text-sm ${dark ? 'text-mint/85' : 'text-muted'}`}>{subtitle}</p>
        <ol className="mt-6 space-y-4">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-3.5">
              <span
                className={`num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold ${
                  dark ? 'bg-white/10 text-mint' : 'border border-emerald-100 bg-mint/70 text-forest'
                }`}
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <h4 className={`flex items-center gap-2 text-[15px] font-bold ${dark ? 'text-white' : 'text-ink'}`}>
                  <Icon icon={step.icon} className={`h-4 w-4 shrink-0 ${dark ? 'text-mint' : 'text-emerald'}`} />
                  {step.title}
                </h4>
                <p className={`mt-0.5 text-sm leading-relaxed ${dark ? 'text-emerald-50/75' : 'text-muted'}`}>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-7">{cta}</div>
      </div>
    </Reveal>
  );
}

export default function HowItWorks({ showAudience = true, heading = true }) {
  return (
    <section id="how-it-works" className="section relative scroll-mt-24 overflow-hidden bg-white">
      <div className="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-mint/70 blur-3xl" aria-hidden="true" />
      <div className="container-x relative">
        {heading ? (
          <SectionHeading
            align="center"
            eyebrow="How FoodBridge Works"
            title="From surplus tray to shared table, in three clear steps."
            description="One transparent workflow connects donors, verified welfare organizations and the people they serve."
          />
        ) : null}

        <Reveal stagger className="relative mt-14 grid gap-5 md:grid-cols-3 md:gap-6">
          {/* Connecting line (desktop) / rail (mobile) */}
          <div
            className="pointer-events-none absolute left-[27px] top-10 hidden h-[calc(100%-5rem)] w-px bg-gradient-to-b from-emerald/50 via-emerald/25 to-transparent max-md:block"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute left-[16%] right-[16%] top-[52px] hidden border-t-2 border-dashed border-emerald/30 md:block"
            aria-hidden="true"
          />
          {STEPS.map((step, index) => (
            <article
              key={step.title}
              className="group card card-hover relative overflow-hidden p-6 pl-[76px] sm:p-7 md:pl-7 md:pt-8 md:text-center"
            >
              <span
                className="pointer-events-none absolute -right-1 -top-4 select-none font-display text-[88px] font-extrabold leading-none text-mint transition-colors duration-300 group-hover:text-emerald-100"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <span className="absolute left-5 top-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-white shadow-lift transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 md:relative md:left-auto md:top-auto md:mx-auto md:h-14 md:w-14">
                <Icon icon={step.icon} className="h-5 w-5 md:h-6 md:w-6" />
                <span className="num absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald text-[11px] font-extrabold text-white">
                  {index + 1}
                </span>
              </span>
              <h3 className="relative mt-1 font-display text-lg font-extrabold text-ink md:mt-5">{step.title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              {index < STEPS.length - 1 ? (
                <span className="absolute bottom-5 right-5 hidden text-emerald/50 md:block" aria-hidden="true">
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </span>
              ) : (
                <span className="absolute bottom-5 right-5 hidden text-emerald md:block" aria-hidden="true">
                  <Icon icon={faCircleCheck} className="h-4 w-4" />
                </span>
              )}
            </article>
          ))}
        </Reveal>

        {showAudience ? (
          <>
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <AudienceCard
                title="For donors"
                subtitle="Restaurants, hotels, caterers, bakeries and households"
                steps={DONOR_STEPS}
                cta={
                  <Button href="/register/donor">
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
                  <Button href="/register/welfare" variant="white">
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
