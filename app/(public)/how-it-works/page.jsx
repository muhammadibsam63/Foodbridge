import Image from 'next/image';
import Link from 'next/link';
import {
  faArrowRight,
  faBuilding,
  faCamera,
  faCircleCheck,
  faClipboardCheck,
  faClock,
  faEye,
  faHandHoldingHeart,
  faIdCard,
  faLock,
  faPaperPlane,
  faQrcode,
  faRobot,
  faShieldHalved,
  faSnowflake,
  faTemperatureLow,
  faThumbsUp,
  faTruckFast,
  faUtensils,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Reveal from '@/components/anim/Reveal';
import PageHero from '@/components/public/PageHero';
import SectionHeading from '@/components/public/SectionHeading';
import HowItWorks from '@/components/public/HowItWorks';
import Faq from '@/components/public/Faq';
import FinalCta from '@/components/public/FinalCta';
import { PUBLIC_FAQ } from '@/components/public/faqItems';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'How It Works',
  description:
    'How FoodBridge works in Karachi: donors list surplus food, verified welfare organizations request it, and every pickup is confirmed with a one-time code or QR.',
};

const DONOR_JOURNEY = [
  {
    icon: faCamera,
    title: 'Create your donor account',
    text: 'Register as a restaurant, hotel, caterer, bakery, grocery store, event organizer or household. It is free.',
  },
  {
    icon: faUtensils,
    title: 'List the surplus food',
    text: 'Add a photo, category, quantity, preparation time, pickup window, storage conditions and handling notes. AI can draft the description for you to review and approve.',
  },
  {
    icon: faShieldHalved,
    title: 'Safety rules run automatically',
    text: 'Timing and storage checks run on the server before listing. Donations outside the safe window cannot be published.',
  },
  {
    icon: faPaperPlane,
    title: 'Receive requests from verified organizations',
    text: 'Only admin-verified welfare organizations can request. Smart matching ranks them by area, capacity and pickup history.',
  },
  {
    icon: faThumbsUp,
    title: 'Accept one request',
    text: 'You choose who collects. Accepting closes other pending requests, and only then is your exact pickup address shared with that organization.',
  },
  {
    icon: faQrcode,
    title: 'Hand over with a one-time code',
    text: 'Mark the donation ready. A 6-digit code and QR token are created. The pickup is confirmed once, at handover, and recorded.',
  },
];

const ORG_JOURNEY = [
  {
    icon: faIdCard,
    title: 'Register your organization',
    text: 'Share your registration number, contact details, area, daily capacity and the food types you can handle.',
  },
  {
    icon: faClipboardCheck,
    title: 'Pass admin verification',
    text: 'A FoodBridge admin reviews your application. Only approved organizations can request donations.',
  },
  {
    icon: faUtensils,
    title: 'Browse live donations',
    text: 'See quantity, storage, pickup window and approximate area. Recommendations are ranked for your area and capacity.',
  },
  {
    icon: faPaperPlane,
    title: 'Send a request with your collection plan',
    text: 'Tell the donor who is collecting, when, and how much you can take. The donor reviews and decides.',
  },
  {
    icon: faTruckFast,
    title: 'Collect and inspect',
    text: 'After acceptance you receive the exact address. Inspect the food at handover and refuse anything that does not match the listing.',
  },
  {
    icon: faHandHoldingHeart,
    title: 'Verify, then record distribution',
    text: 'Enter the donor code or scan the QR to confirm pickup, then record how the food was distributed for your reports.',
  },
];

const SAFETY_RULES = [
  {
    icon: faClock,
    title: 'Preparation time matters',
    text: 'Every listing declares when the food was prepared and the pickup window. The platform checks the maximum age for that food type and storage.',
  },
  {
    icon: faSnowflake,
    title: 'Storage is declared honestly',
    text: 'Ambient, refrigerated, frozen or hot holding: the storage condition is part of the listing and part of the safety check.',
  },
  {
    icon: faEye,
    title: 'Inspection at handover',
    text: 'Receiving organizations inspect smell, appearance, packaging and temperature before accepting. FoodBridge never certifies food as safe.',
  },
  {
    icon: faTemperatureLow,
    title: 'Expired listings close themselves',
    text: 'When the pickup window ends, the donation expires automatically and open requests close, so stale food is never shown as available.',
  },
];

function Journey({ id, eyebrow, title, description, steps, cta, image, imageAlt, flip = false, tone = 'light' }) {
  const dark = tone === 'dark';
  return (
    <section id={id} className={`section scroll-mt-24 ${dark ? 'relative overflow-hidden bg-forest text-white' : 'bg-graphite'}`}>
      {dark ? (
        <>
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{ backgroundImage: 'radial-gradient(rgba(244,240,231,0.15) 1px, transparent 1px)', backgroundSize: '26px 26px' }}
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
        </>
      ) : null}
      <div className="container-x relative grid gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
        <div className={flip ? 'lg:order-2' : ''}>
          <div className="lg:sticky lg:top-28">
            <SectionHeading eyebrow={eyebrow} title={title} description={description} tone={dark ? 'dark' : 'light'} />
            <Reveal delay={0.08} className="relative mt-8 overflow-hidden rounded-[32px] border border-line shadow-lift">
              <div className="relative aspect-[16/10] bg-emerald-50">
                <Image src={image} alt={imageAlt} fill sizes="(max-width: 1024px) 92vw, 500px" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/45 via-transparent to-transparent" aria-hidden="true" />
              </div>
            </Reveal>
            <Reveal delay={0.12} className="mt-7">
              {cta}
            </Reveal>
          </div>
        </div>

        <Reveal stagger className={`relative grid gap-4 ${flip ? 'lg:order-1' : ''}`}>
          <div
            className={`pointer-events-none absolute bottom-8 left-[27px] top-8 w-px ${dark ? 'bg-gradient-to-b from-charcoal/50 via-charcoal/20 to-transparent' : 'bg-gradient-to-b from-emerald/50 via-emerald/20 to-transparent'}`}
            aria-hidden="true"
          />
          {steps.map((step, index) => (
            <article
              key={step.title}
              className={
                dark
                  ? 'group relative flex gap-4 rounded-3xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:bg-white/[0.1] sm:p-6'
                  : 'group card card-hover relative flex gap-4 p-5 sm:p-6'
              }
            >
              <span
                className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-lift transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 ${
                  dark ? 'bg-graphite text-softemerald' : 'bg-forest text-white'
                }`}
              >
                <Icon icon={step.icon} className="h-6 w-6" />
                <span className="num absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-charcoal bg-emerald text-[11px] font-extrabold text-white">
                  {index + 1}
                </span>
              </span>
              <div className="min-w-0 pt-1">
                <h3 className={`font-display text-[17px] font-extrabold ${dark ? 'text-white' : 'text-ink'}`}>{step.title}</h3>
                <p className={`mt-1.5 text-sm leading-relaxed ${dark ? 'text-emerald-50/80' : 'text-muted'}`}>{step.text}</p>
              </div>
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="How It Works"
        title={
          <>
            Surplus food in. <span className="text-emerald">Shared meals out.</span>
          </>
        }
        description="FoodBridge connects Karachi donors with verified welfare organizations through one clear, accountable workflow: list, request, accept, collect with a one-time code, and record the distribution."
        image="/images/produce.jpg"
        imageAlt="Fresh produce ready to be rescued and shared"
      >
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button href="/register/donor" size="lg" className="w-full shadow-lift sm:w-auto">
            <Icon icon={faHandHoldingHeart} className="h-4 w-4" />
            Donate Food
          </Button>
          <Button href="/available-food" size="lg" variant="outline" className="w-full bg-graphite sm:w-auto">
            <Icon icon={faUtensils} className="h-4 w-4 text-emerald" />
            Explore Donations
          </Button>
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] font-medium text-ink/85">
          <li className="inline-flex items-center gap-2">
            <Icon icon={faShieldHalved} className="h-4 w-4 text-emerald" />
            Verified organizations only
          </li>
          <li className="inline-flex items-center gap-2">
            <Icon icon={faQrcode} className="h-4 w-4 text-emerald" />
            One-time pickup codes
          </li>
          <li className="inline-flex items-center gap-2">
            <Icon icon={faRobot} className="h-4 w-4 text-emerald" />
            AI-assisted, human-approved
          </li>
        </ul>
      </PageHero>

      <HowItWorks />

      <Journey
        id="for-donors"
        eyebrow="For donors"
        title="Your surplus, collected by people you can trust."
        description="Restaurants, hotels, caterers, bakeries, grocers, event organizers and households: list in minutes, choose who collects, and keep your address private until you accept."
        steps={DONOR_JOURNEY}
        image="/images/cooked.jpg"
        imageAlt="Freshly cooked food ready to list as a donation"
        cta={
          <Button href="/register/donor" size="lg" className="w-full shadow-lift sm:w-auto">
            Start donating
            <Icon icon={faArrowRight} className="h-4 w-4" />
          </Button>
        }
      />

      <Journey
        id="for-organizations"
        eyebrow="For welfare organizations"
        title="A dependable source of meals, with clear records."
        description="Charities, community kitchens and relief teams get verified access to live donations, ranked recommendations and a complete pickup history for reporting."
        steps={ORG_JOURNEY}
        image="/images/impact.jpg"
        imageAlt="Community members supported by food donations"
        flip
        tone="dark"
        cta={
          <Button href="/register/welfare" size="lg" variant="white" className="w-full sm:w-auto">
            <Icon icon={faBuilding} className="h-4 w-4" />
            Register your organization
          </Button>
        }
      />

      {/* Pickup verification + privacy */}
      <section className="section bg-canvas">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="Trust at the handover"
            title="Verified pickup. Private addresses."
            description="The two moments that matter most are protected by design, not by promises."
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <Reveal className="card card-hover relative overflow-hidden p-7 sm:p-9">
              <span className="pointer-events-none absolute -right-3 -top-5 select-none font-display text-[110px] font-extrabold leading-none text-cream" aria-hidden="true">
                QR
              </span>
              <span className="relative flex h-14 w-14 items-center justify-center rounded-3xl bg-forest text-white shadow-lift">
                <Icon icon={faQrcode} className="h-6 w-6" />
              </span>
              <h3 className="relative mt-6 font-display text-2xl font-extrabold text-ink">One-time pickup verification</h3>
              <p className="relative mt-3 text-[15px] leading-relaxed text-muted">
                When the donor marks a donation ready, FoodBridge creates a one-time 6-digit code and a QR token. The
                organization enters the code or opens the QR link at handover. Each code works once and expires
                automatically, so the same food can never be collected twice.
              </p>
              <ul className="relative mt-6 space-y-2.5 text-sm font-medium text-ink/85">
                {['Code is issued only after the donor accepts and marks ready', 'Single use, with automatic expiry', 'Both sides are notified when pickup is verified'].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={0.08} className="card card-hover relative overflow-hidden p-7 sm:p-9">
              <span className="pointer-events-none absolute -right-3 -top-5 select-none font-display text-[110px] font-extrabold leading-none text-cream" aria-hidden="true">
                <Icon icon={faLock} className="h-24 w-24" />
              </span>
              <span className="relative flex h-14 w-14 items-center justify-center rounded-3xl bg-mint text-softemerald">
                <Icon icon={faLock} className="h-6 w-6" />
              </span>
              <h3 className="relative mt-6 font-display text-2xl font-extrabold text-ink">Your address stays private</h3>
              <p className="relative mt-3 text-[15px] leading-relaxed text-muted">
                Public listings show only the approximate pickup area, such as Clifton or Gulshan-e-Iqbal, with an area
                circle on the map. The exact address is shared only with the one organization whose request you accept.
              </p>
              <ul className="relative mt-6 space-y-2.5 text-sm font-medium text-ink/85">
                {['Approximate area on every public page', 'Exact address shared after acceptance only', 'You can decline any request, for any reason'].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Safety rules */}
      <section className="section border-y border-line bg-graphite">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <div className="lg:sticky lg:top-28">
                <SectionHeading
                  eyebrow="Food safety rules"
                  title="Guardrails before anything is listed."
                  description="FoodBridge does not certify food as safe. Instead, timing and storage rules, honest declarations and inspection at handover make the safe path the easy path."
                />
                <Reveal delay={0.08} className="mt-7 rounded-3xl border border-emerald-100 bg-mint/70 p-5 text-sm leading-relaxed text-softemerald">
                  <p className="flex items-start gap-2.5">
                    <Icon icon={faWandMagicSparkles} className="mt-0.5 h-5 w-5 shrink-0 text-emerald" />
                    <span>
                      <strong className="font-extrabold">AI guidance, never AI certification.</strong> AI can flag missing
                      details and share handling tips. It cannot mark food as safe.
                    </span>
                  </p>
                </Reveal>
                <Reveal delay={0.12} className="mt-6">
                  <Button href="/about" variant="outline" className="w-full bg-graphite sm:w-auto">
                    Read our safety commitment
                    <Icon icon={faArrowRight} className="h-4 w-4" />
                  </Button>
                </Reveal>
              </div>
            </div>
            <Reveal stagger className="grid gap-4 sm:grid-cols-2">
              {SAFETY_RULES.map((rule) => (
                <article key={rule.title} className="group card card-hover p-6">
                  <span className="icon-tile transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                    <Icon icon={rule.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-[16px] font-extrabold text-ink">{rule.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{rule.text}</p>
                </article>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section bg-canvas">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="Questions, answered"
            title="Before your first donation or request"
            description="The questions donors and organizations ask us most."
          />
          <Reveal className="mt-10">
            <Faq items={PUBLIC_FAQ} />
          </Reveal>
          <p className="mt-7 text-center text-sm text-muted">
            Still unsure?{' '}
            <Link href="/contact" className="link">
              Contact the FoodBridge team
            </Link>{' '}
            or use the Ask AI button on this page.
          </p>
        </div>
      </section>

      <FinalCta />
    </>
  );
}
