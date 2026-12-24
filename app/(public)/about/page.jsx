import Image from 'next/image';
import Link from 'next/link';
import {
  faArrowRight,
  faBuilding,
  faBullseye,
  faClipboardCheck,
  faEye,
  faHandHoldingHeart,
  faLeaf,
  faQrcode,
  faShieldHalved,
  faTemperatureLow,
  faTrashCan,
  faUtensils,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Reveal from '@/components/anim/Reveal';
import PageHero from '@/components/public/PageHero';
import SectionHeading from '@/components/public/SectionHeading';
import FinalCta from '@/components/public/FinalCta';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'About',
  description: 'FoodBridge connects surplus food with verified welfare organizations across Karachi. Read our mission, vision and food safety commitment.',
};

const SAFETY_COMMITMENTS = [
  {
    icon: faTemperatureLow,
    title: 'Timing and storage rules before listing',
    text: 'Cooked meals at room temperature, hot holding, refrigerated and frozen food each have a maximum age from preparation to the end of the pickup window. Donations outside these limits cannot be published.',
  },
  {
    icon: faClipboardCheck,
    title: 'Honest declarations, no false promises',
    text: 'Donors declare preparation time, storage conditions and handling details. FoodBridge shows these facts as declared. The platform never labels a donation as certified safe.',
  },
  {
    icon: faEye,
    title: 'Inspection at handover',
    text: 'Receiving organizations are required to inspect the food (smell, appearance, packaging, temperature) before they accept it at pickup. They can refuse food that does not match the listing.',
  },
  {
    icon: faQrcode,
    title: 'Accountable pickups',
    text: 'A one-time pickup code and QR token confirm each handover. Codes expire and cannot be reused, so every completed donation has a verified record.',
  },
  {
    icon: faWandMagicSparkles,
    title: 'AI guidance, never AI certification',
    text: 'AI food safety guidance gives practical handling tips and flags missing information. It cannot mark food as safe and never replaces the judgment of trained food handlers.',
  },
];

const WORKFLOW = [
  { title: 'Donor lists food', text: 'Details are validated on the server. Unsafe timing or missing information is blocked or flagged.' },
  { title: 'Verified organization requests', text: 'Only approved organizations can request. Public pages show the pickup area, never the private address.' },
  { title: 'Donor accepts one request', text: 'Accepting is atomic. Other pending requests close automatically so the same food is never promised twice.' },
  { title: 'Ready for pickup and code issued', text: 'The donor marks the donation ready. A one-time 6-digit code and QR token are generated.' },
  { title: 'Pickup verified', text: 'The organization enters the code or scans the QR. The code is consumed and both sides are notified.' },
  { title: 'Distribution recorded', text: 'The organization records how the food was distributed, closing the loop with real data on the impact page.' },
];

const VALUES = [
  { icon: faLeaf, title: 'Waste less', text: 'Edible surplus belongs on plates, not in landfill.' },
  { icon: faShieldHalved, title: 'Verify first', text: 'Only checked organizations collect food from donors.' },
  { icon: faHandHoldingHeart, title: 'Share with dignity', text: 'Communities receive food through organizations they trust.' },
  { icon: faClipboardCheck, title: 'Record everything', text: 'Every pickup leaves a clear, honest record.' },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About FoodBridge"
        title={
          <>
            We connect good food with <span className="text-emerald">people who need it most.</span>
          </>
        }
        description="FoodBridge is an AI-assisted food donation and welfare management platform built for Karachi. We help donors move surplus food quickly and help verified welfare organizations find, collect and record it."
        image="/images/hero.jpg"
        imageAlt="Volunteers packing boxes of surplus food for distribution"
      >
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button href="/how-it-works" size="lg" className="w-full shadow-lift sm:w-auto">
            See how it works
            <Icon icon={faArrowRight} className="h-4 w-4" />
          </Button>
          <Button href="/impact" size="lg" variant="outline" className="w-full bg-graphite sm:w-auto">
            Our impact so far
          </Button>
        </div>
      </PageHero>

      {/* Mission & vision */}
      <section className="section bg-canvas">
        <div className="container-x">
          <div className="grid gap-6 lg:grid-cols-2">
            <Reveal className="card card-hover relative overflow-hidden p-7 sm:p-9">
              <span className="pointer-events-none absolute -right-4 -top-6 select-none font-display text-[120px] font-extrabold leading-none text-mint" aria-hidden="true">
                M
              </span>
              <span className="relative flex h-14 w-14 items-center justify-center rounded-3xl bg-forest text-white shadow-lift">
                <Icon icon={faBullseye} className="h-6 w-6" />
              </span>
              <h2 className="relative mt-6 font-display text-2xl font-extrabold text-ink sm:text-3xl">Our mission</h2>
              <p className="relative mt-3 text-[16px] leading-relaxed text-muted">
                To rescue edible surplus food across Karachi and route it safely to verified welfare organizations, with
                transparency at every step of the handover.
              </p>
              <ul className="relative mt-6 space-y-3 text-[15px] font-medium text-ink/85">
                <li className="flex gap-3">
                  <span className="icon-tile h-9 w-9 rounded-xl"><Icon icon={faLeaf} className="h-4 w-4" /></span>
                  <span className="pt-1.5">Reduce food waste from kitchens, events and bakeries.</span>
                </li>
                <li className="flex gap-3">
                  <span className="icon-tile h-9 w-9 rounded-xl"><Icon icon={faHandHoldingHeart} className="h-4 w-4" /></span>
                  <span className="pt-1.5">Make surplus food easy to find for community kitchens.</span>
                </li>
                <li className="flex gap-3">
                  <span className="icon-tile h-9 w-9 rounded-xl"><Icon icon={faShieldHalved} className="h-4 w-4" /></span>
                  <span className="pt-1.5">Keep every handover safe, verified and traceable.</span>
                </li>
              </ul>
            </Reveal>

            <Reveal delay={0.08} className="relative overflow-hidden rounded-3xl bg-forest p-7 text-white shadow-lift sm:p-9">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{ backgroundImage: 'radial-gradient(rgba(244,240,231,0.15) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
                aria-hidden="true"
              />
              <span className="relative flex h-14 w-14 items-center justify-center rounded-3xl bg-white/10 text-emerald-50">
                <Icon icon={faEye} className="h-6 w-6" />
              </span>
              <h2 className="relative mt-6 font-display text-2xl font-extrabold text-white sm:text-3xl">Our vision</h2>
              <p className="relative mt-3 text-[16px] leading-relaxed text-emerald-50/85">
                A Karachi where good food never goes to waste while families go hungry, and where any restaurant, caterer
                or household can turn surplus into a reliable meal for a neighbour in minutes.
              </p>
              <div className="relative mt-7 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
                  <p className="font-display text-sm font-extrabold text-white">For donors</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-emerald-50/85">A simple, trustworthy way to give surplus food.</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
                  <p className="font-display text-sm font-extrabold text-white">For organizations</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-emerald-50/85">A dependable source of meals with clear records.</p>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal stagger className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {VALUES.map((value) => (
              <article key={value.title} className="group card card-hover p-6">
                <span className="icon-tile transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                  <Icon icon={value.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-[16px] font-extrabold text-ink">{value.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{value.text}</p>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      {/* The problem */}
      <section className="section bg-graphite">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="min-w-0">
            <SectionHeading eyebrow="The food wastage problem" title="Karachi cooks more food than it shares." />
            <Reveal delay={0.06}>
              <div className="mt-5 space-y-4 text-[16px] leading-relaxed text-muted">
                <p>
                  Karachi is one of the world&apos;s largest cities, with thousands of restaurants, hotels, caterers,
                  bakeries and wedding halls preparing food every day. When a function ends or a kitchen closes, a large
                  share of perfectly edible food is thrown away.
                </p>
                <p>
                  Globally, the Food and Agriculture Organization estimates that roughly one-third of food produced for
                  people is lost or wasted. In Pakistan, food insecurity remains widespread, and welfare organizations
                  that serve low-income families often lack a steady supply of meals.
                </p>
                <p>
                  The gap is not only food. It is coordination. Donors do not know which organization can collect food
                  today, and organizations do not know where surplus is available. FoodBridge closes that gap.
                </p>
              </div>
              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                {[
                  { icon: faTrashCan, stat: 'Wasted', text: 'Edible surplus goes to landfill' },
                  { icon: faUtensils, stat: 'Needed', text: 'Community kitchens need steady meals' },
                  { icon: faBuilding, stat: 'Missing', text: 'No trusted link between the two' },
                ].map((item) => (
                  <div key={item.stat} className="rounded-3xl border border-line bg-canvas p-4 transition hover:border-emerald/30 hover:bg-mint/40">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-graphite text-emerald shadow-soft">
                      <Icon icon={item.icon} className="h-4 w-4" />
                    </span>
                    <p className="mt-3 font-display text-sm font-extrabold text-ink">{item.stat}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.text}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.08} className="relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-[32px] border border-line shadow-lift">
                <Image src="/images/cooked.jpg" alt="Freshly cooked biryani that could be shared instead of wasted" fill sizes="(max-width: 1024px) 92vw, 540px" className="object-cover" />
              </div>
              <div className="relative aspect-square overflow-hidden rounded-[28px] border border-line shadow-card">
                <Image src="/images/bakery.jpg" alt="Fresh bakery bread" fill sizes="(max-width: 1024px) 45vw, 260px" className="object-cover" />
              </div>
              <div className="relative aspect-square overflow-hidden rounded-[28px] border border-line shadow-card">
                <Image src="/images/fruits.jpg" alt="Fresh fruit basket" fill sizes="(max-width: 1024px) 45vw, 260px" className="object-cover" />
              </div>
            </div>
            <div className="mt-4 flex items-start gap-3 rounded-3xl border border-emerald-100 bg-mint/70 px-5 py-4 text-sm leading-relaxed text-softemerald">
              <Icon icon={faHandHoldingHeart} className="mt-0.5 h-5 w-5 shrink-0 text-emerald" />
              <p>
                <strong className="font-extrabold">Our answer:</strong> a shared platform where surplus food is listed in
                minutes, verified organizations request it, and every pickup is confirmed with a one-time code.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Workflow */}
      <section className="section border-y border-line bg-soft/60">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="Platform workflow"
            title="How a donation moves through FoodBridge"
            description="Every step is checked on the server, timestamped and recorded in an audit trail."
          />
          <Reveal stagger className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORKFLOW.map((step, index) => (
              <article key={step.title} className="group card card-hover relative overflow-hidden p-6 sm:p-7">
                <span className="pointer-events-none absolute -right-1 -top-4 select-none font-display text-[84px] font-extrabold leading-none text-mint transition-colors group-hover:text-emerald-100" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="num relative flex h-11 w-11 items-center justify-center rounded-2xl bg-forest font-display text-sm font-extrabold text-white shadow-lift">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="relative mt-5 font-display text-[16px] font-extrabold text-ink">{step.title}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              </article>
            ))}
          </Reveal>
          <p className="mt-8 text-center text-sm text-muted">
            Want the donor and organization walkthrough?{' '}
            <Link href="/how-it-works" className="link">
              Read How It Works
            </Link>
          </p>
        </div>
      </section>

      {/* Food safety commitment */}
      <section className="section bg-graphite">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="Our commitment to food safety"
            title="Safe by design, honest by default"
            description="FoodBridge is not a food inspector and does not certify food. We build guardrails that make safe handling the easy path and make risky donations hard to publish."
          />
          <Reveal stagger className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2">
            {SAFETY_COMMITMENTS.map((item, index) => (
              <article
                key={item.title}
                className={`group card card-hover flex gap-4 p-6 sm:p-7 ${index === SAFETY_COMMITMENTS.length - 1 ? 'sm:col-span-2' : ''}`}
              >
                <span className="icon-tile h-12 w-12 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                  <Icon icon={item.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-[16px] font-extrabold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p>
                </div>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      <FinalCta
        title="Join the bridge between surplus and need."
        description="Whether you run a restaurant or a community kitchen, your next donation starts with one free account."
      />
    </>
  );
}
