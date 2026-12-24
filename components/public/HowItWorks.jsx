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
          ? 'relative overflow-hidden rounded-3xl border border-emeralddeep/40 bg-[#EFF6F1] p-6 text-ivory shadow-lift sm:p-8'
          : 'card card-hover p-6 sm:p-8'
      }
    >
      <div className="relative">
        <h3 className="font-display text-xl font-extrabold text-ivory">{title}</h3>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
        <ol className="mt-6 space-y-4">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-3.5">
              <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-charcoal font-display text-sm font-extrabold text-gold">
                {index + 1}
              </span>
              <div className="min-w-0">
                <h4 className="flex items-center gap-2 text-[15px] font-bold text-ivory">
                  <Icon icon={step.icon} className="h-4 w-4 shrink-0 text-gold" />
                  {step.title}
                </h4>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{step.text}</p>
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
    <section id="how-it-works" className="section relative scroll-mt-24 overflow-hidden bg-graphite">
      <div className="container-x relative">
        {heading ? (
          <SectionHeading
            align="center"
            eyebrow="How FoodBridge Works"
            title="From surplus tray to shared table, in five clear steps."
            description="One transparent workflow connects donors, verified welfare organizations, volunteers and the people they serve."
          />
        ) : null}

        <Reveal stagger className="relative mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, index) => (
            <article key={step.title} className="group card card-hover relative overflow-hidden p-6">
              <p className="num font-display text-[13px] font-extrabold tracking-[0.3em] text-gold" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </p>
              <span className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/25 bg-charcoal text-gold transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                <Icon icon={step.icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold text-ivory">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              {index < STEPS.length - 1 ? (
                <span className="absolute bottom-5 right-5 text-gold/50" aria-hidden="true">
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </span>
              ) : null}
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
