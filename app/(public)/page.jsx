import Image from 'next/image';
import Link from 'next/link';
import {
  faArrowRight,
  faBuilding,
  faCircleCheck,
  faClipboardCheck,
  faHandHoldingHeart,
  faIdCard,
  faLeaf,
  faLocationDot,
  faLock,
  faPaperPlane,
  faQrcode,
  faRecycle,
  faRoute,
  faSeedling,
  faShieldHalved,
  faStore,
  faThumbsUp,
  faTruckFast,
  faUsers,
  faUtensils,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonorProfile from '@/models/DonorProfile';
import { getPublicStats } from '@/services/analyticsService';
import { publicDonation } from '@/lib/shapes';
import { AREA_NAMES, CATEGORIES } from '@/lib/constants';
import { PUBLIC_FAQ } from '@/components/public/faqItems';
import Hero from '@/components/public/Hero';
import HowItWorks from '@/components/public/HowItWorks';
import AiFeatures from '@/components/public/AiFeatures';
import Faq from '@/components/public/Faq';
import DonationCard from '@/components/public/DonationCard';
import SectionHeading from '@/components/public/SectionHeading';
import FinalCta from '@/components/public/FinalCta';
import { InstallSection } from '@/components/pwa/InstallApp';
import Reveal from '@/components/anim/Reveal';
import CountUp from '@/components/anim/CountUp';
import Preloader from '@/components/anim/Preloader';
import Button from '@/components/ui/Button';
import { formatNumber } from '@/utils/format';

export const dynamic = 'force-dynamic';

const DONOR_BENEFITS = [
  'Reach verified welfare organizations across Karachi',
  'Choose who collects your food. Accept or decline every request',
  'Your exact pickup address stays private until you accept',
  'AI helps you write a clear, honest description in seconds',
  'Track every pickup and see your total impact',
];

const ORG_BENEFITS = [
  'See live donations with quantity, storage and pickup window',
  'Distance-ranked recommendations based on your area and capacity',
  'Collect with a one-time code or QR that stops duplicate pickups',
  'Clear records of every pickup and distribution for your reports',
  'Free to use for all verified welfare organizations',
];

const RESCUE_STAGES = [
  { icon: faUtensils, title: 'Listed', text: 'Donor publishes surplus with timing and storage details.' },
  { icon: faPaperPlane, title: 'Requested', text: 'Verified organizations send a collection request.' },
  { icon: faThumbsUp, title: 'Accepted', text: 'Donor accepts one request. Others close automatically.' },
  { icon: faTruckFast, title: 'Ready for pickup', text: 'Exact address is shared with the accepted organization.' },
  { icon: faQrcode, title: 'Verified pickup', text: 'One-time code or QR confirms the handover, once.' },
  { icon: faClipboardCheck, title: 'Distribution recorded', text: 'The organization records how the food was shared.' },
];

const VERIFICATION_STEPS = [
  {
    icon: faIdCard,
    title: 'Registration details',
    text: 'Organizations register with their registration number, contact details, area and daily capacity.',
  },
  {
    icon: faClipboardCheck,
    title: 'Admin review',
    text: 'A FoodBridge admin reviews every application and approves or rejects it. No self-approval.',
  },
  {
    icon: faShieldHalved,
    title: 'Verified access',
    text: 'Only approved organizations can request donations, see exact addresses after acceptance, and collect food.',
  },
];

const MARQUEE_ITEMS = [
  'Rescue Food',
  'Reduce Waste',
  'Feed Hope',
  'Verified Organizations',
  'One-Time Pickup Codes',
  'Karachi',
];

const COMMUNITY_ROLES = [
  { icon: faStore, title: 'Restaurants, hotels and caterers', text: 'Turn end-of-service surplus into community meals instead of landfill.' },
  { icon: faSeedling, title: 'Bakeries, grocers and households', text: 'Bread, produce and packaged food can be listed in minutes.' },
  { icon: faBuilding, title: 'Welfare organizations', text: 'Community kitchens and relief teams collect with verified handovers.' },
  { icon: faUsers, title: 'Neighbours across Karachi', text: 'Every rescued tray reaches families through organizations they already trust.' },
];

export default async function HomePage() {
  // No expiry sweep here: it ran twice per homepage visit (page + stats)
  // and made the homepage take ~8s. Featured donations already filter
  // pickupWindowEnd > now, stats are cached 60s, and the throttled sweep
  // still runs on browse/request/pickup paths to close expired records.
  await connectDB();

  const [stats, featuredDocs] = await Promise.all([
    getPublicStats(),
    Donation.find({ status: { $in: ['available', 'requested'] }, pickupWindowEnd: { $gt: new Date() } })
      .sort({ createdAt: -1 })
      .limit(3)
      .lean(),
  ]);

  const donorIds = [...new Set(featuredDocs.map((d) => String(d.donor)))];
  const profiles = await DonorProfile.find({ user: { $in: donorIds } }).select('user donorType').lean();
  const profileMap = new Map(profiles.map((p) => [String(p.user), p]));
  const featured = featuredDocs.map((d) => publicDonation({ ...d, donorType: profileMap.get(String(d.donor))?.donorType || null }));

  const statItems = [
    { icon: faUtensils, label: 'Meals rescued', value: stats.mealsDistributed, suffix: '+', note: 'Servings in completed donations' },
    { icon: faCircleCheck, label: 'Donations completed', value: stats.completedDonations, suffix: '', note: 'Verified through pickup codes' },
    { icon: faUsers, label: 'Active donors', value: stats.activeDonors, suffix: '', note: 'Donors active in the last 90 days' },
    {
      icon: faBuilding,
      label: 'Participating organizations',
      value: stats.participatingOrganizations,
      suffix: '',
      note: `${stats.approvedOrganizations} verified by FoodBridge`,
    },
  ];

  return (
    <>
      <Preloader />
      <Hero stats={stats} />

      {/* Trust marquee: CSS loop, pauses on hover, static under reduced motion.
          Extra bottom padding lets the forest stats card overlap the mint band. */}
      <section className="fb-marquee relative overflow-hidden border-y border-emerald-100 bg-mint pb-16 pt-5" aria-label="What FoodBridge stands for">
        <div className="fb-marquee-track flex w-max">
          {[0, 1].map((group) => (
            <div key={group} className="flex shrink-0 items-center" aria-hidden={group === 1 ? 'true' : undefined}>
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="flex items-center gap-6 pr-6 font-display text-sm font-extrabold uppercase tracking-[0.18em] text-forest sm:gap-8 sm:pr-8 sm:text-base"
                >
                  {item}
                  <Icon icon={faLeaf} className="h-3.5 w-3.5 shrink-0 text-fresh" />
                </span>
              ))}
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-mint to-transparent sm:w-28" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-mint to-transparent sm:w-28" aria-hidden="true" />
      </section>

      {/* Live impact metrics: deep-forest band overlapping the marquee */}
      <section className="relative z-10" aria-label="FoodBridge impact in numbers">
        <div className="container-x">
          <Reveal className="fb-shine relative -mt-12 overflow-hidden rounded-[28px] border border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 shadow-lift">
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.15) 1px, transparent 1px)', backgroundSize: '26px 26px' }}
              aria-hidden="true"
            />
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-fresh/25 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-28 left-10 h-56 w-56 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
            <div className="relative grid grid-cols-2 lg:grid-cols-4">
              {statItems.map((item, index) => (
                <div
                  key={item.label}
                  className={`min-w-0 px-5 py-7 sm:px-7 sm:py-8 ${index % 2 === 1 ? 'border-l border-white/10' : ''} ${
                    index > 1 ? 'border-t border-white/10 lg:border-t-0' : ''
                  } ${index > 0 ? 'lg:border-l lg:border-white/10' : ''}`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-mint">
                    <Icon icon={item.icon} className="h-4 w-4" />
                  </span>
                  <p className="num mt-4 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                    <CountUp value={item.value} suffix={item.suffix} />
                  </p>
                  <p className="mt-2 text-sm font-bold text-emerald-50">{item.label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-emerald-50/65">{item.note}</p>
                </div>
              ))}
            </div>
            <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-white/[0.06] px-5 py-3.5 text-xs text-emerald-50/80 sm:px-7">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 animate-pulseSoft rounded-full bg-fresh" aria-hidden="true" />
                Live numbers from the FoodBridge database. They update as donations are completed.
              </span>
              <Link href="/impact" className="inline-flex items-center gap-1.5 font-bold text-mint transition hover:text-white">
                See the full impact report
                <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <HowItWorks />

      {/* Featured food donations (real listings) */}
      <section className="section relative overflow-hidden bg-canvas">
        <div className="pointer-events-none absolute -right-32 top-16 h-80 w-80 rounded-full bg-mint blur-3xl" aria-hidden="true" />
        <div className="container-x relative">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Available now"
              title="Featured food donations"
              description="Surplus food listed by donors in Karachi, ready for a verified welfare organization to collect."
              className="max-w-xl"
            />
            <Reveal delay={0.08} className="shrink-0">
              <Button href="/available-food" variant="outline" className="w-full bg-graphite sm:w-auto">
                View all donations
                <Icon icon={faArrowRight} className="h-4 w-4" />
              </Button>
            </Reveal>
          </div>

          {featured.length ? (
            <Reveal stagger className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((donation) => (
                <DonationCard key={donation._id} donation={donation} href={`/available-food/${donation._id}`} />
              ))}
            </Reveal>
          ) : (
            <Reveal className="card mt-10 grid overflow-hidden shadow-lift lg:grid-cols-[0.92fr_1.08fr]">
              <div className="relative min-h-[220px] bg-emerald-50 lg:min-h-full">
                <Image
                  src="/images/produce.jpg"
                  alt="Fresh produce ready to be donated"
                  fill
                  sizes="(max-width: 1024px) 92vw, 520px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/55 via-transparent to-transparent" aria-hidden="true" />
                <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-graphite/95 px-3.5 py-1.5 text-xs font-bold text-softemerald shadow-soft backdrop-blur">
                  <span className="h-2 w-2 animate-pulseSoft rounded-full bg-emerald" aria-hidden="true" />
                  New listings appear here live
                </span>
              </div>
              <div className="p-6 sm:p-9">
                <span className="icon-tile">
                  <Icon icon={faUtensils} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold text-ink">No live donations right now</h3>
                <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted">
                  When a donor lists surplus food in Karachi, it appears here with its quantity, pickup area and
                  deadline. Be the first to list food today, or register your organization so you are ready to collect.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Button href="/register/donor">
                    <Icon icon={faHandHoldingHeart} className="h-4 w-4" />
                    Donate Food
                  </Button>
                  <Button href="/available-food" variant="outline">
                    Browse available food
                    <Icon icon={faArrowRight} className="h-4 w-4" />
                  </Button>
                </div>
                <p className="mt-7 text-xs font-semibold uppercase tracking-wide text-muted">Browse by category</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {CATEGORIES.slice(0, 6).map((category) => (
                    <Link
                      key={category.value}
                      href={`/available-food?category=${category.value}`}
                      className="chip transition hover:border-emerald/40 hover:bg-mint active:scale-[0.97]"
                    >
                      {category.label}
                    </Link>
                  ))}
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* Why FoodBridge */}
      <section className="section bg-graphite">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal className="relative order-2 lg:order-1">
            <div className="absolute -left-4 -top-4 h-36 w-36 rounded-[32px] bg-mint" aria-hidden="true" />
            <div className="absolute -bottom-5 -right-3 h-28 w-28 rounded-full border-2 border-dashed border-emerald/30" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-b-[32px] rounded-t-[160px] border border-line bg-canvas shadow-lift">
              <div className="relative aspect-[4/3.05]">
                <Image
                  src="/images/impact.jpg"
                  alt="Children smiling in a community FoodBridge supports through food donations"
                  fill
                  sizes="(max-width: 1024px) 92vw, 560px"
                  className="object-cover"
                />
              </div>
              <div className="flex items-center gap-3.5 bg-graphite px-5 py-4">
                <span className="icon-tile">
                  <Icon icon={faHandHoldingHeart} className="h-5 w-5" />
                </span>
                <p className="text-sm leading-relaxed text-muted">
                  Every box collected is a meal that does not go to waste and a family that eats tonight.
                </p>
              </div>
            </div>
            <div className="absolute -right-2 top-6 hidden rotate-3 overflow-hidden rounded-3xl border-4 border-charcoal shadow-pop sm:block lg:-right-5">
              <div className="relative aspect-square w-32 bg-emerald-50">
                <Image src="/images/bakery.jpg" alt="Fresh bakery bread ready to share" fill sizes="128px" className="object-cover" />
              </div>
            </div>
          </Reveal>

          <div className="order-1 min-w-0 lg:order-2">
            <SectionHeading
              eyebrow="Our mission"
              title="Good food ends up in bins while neighbours go hungry. We built the bridge between them."
            />
            <Reveal delay={0.06}>
              <p className="mt-5 text-[16px] leading-relaxed text-muted">
                Karachi&apos;s restaurants, hotels, caterers and households throw away edible surplus every day. At the
                same time, welfare organizations serving low-income communities struggle to find reliable food sources.
              </p>
              <p className="mt-3 text-[16px] leading-relaxed text-muted">
                FoodBridge makes the handover simple, safe and accountable: structured listings, verified organizations,
                one-time pickup codes and a complete record of every donation.
              </p>
              <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: faLocationDot, text: 'Built for Karachi neighbourhoods' },
                  { icon: faShieldHalved, text: 'Verified organizations only' },
                  { icon: faLeaf, text: 'Less waste, more meals' },
                  { icon: faCircleCheck, text: 'Every pickup verified' },
                ].map((item) => (
                  <li
                    key={item.text}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-canvas px-4 py-3.5 text-sm font-semibold text-ink transition hover:border-emerald/30 hover:bg-mint/40"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-graphite text-emerald shadow-soft">
                      <Icon icon={item.icon} className="h-4 w-4" />
                    </span>
                    {item.text}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button href="/about">
                  Learn about FoodBridge
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </Button>
                <Button href="/impact" variant="ghost">
                  See our impact
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </Button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Rescue process */}
      <section className="section-tight border-y border-line bg-soft/60">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <SectionHeading
              eyebrow="The rescue process"
              title="Every donation follows the same accountable path."
              description="No side deals, no duplicate promises. Each stage is checked on the server and recorded."
              className="max-w-2xl"
            />
            <Reveal delay={0.08} className="shrink-0">
              <Button href="/how-it-works" variant="outline" className="w-full bg-graphite sm:w-auto">
                <Icon icon={faRoute} className="h-4 w-4 text-emerald" />
                Full walkthrough
              </Button>
            </Reveal>
          </div>
          <Reveal stagger className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {RESCUE_STAGES.map((stage, index) => (
              <article key={stage.title} className="group card card-hover relative overflow-hidden p-5">
                <span className="pointer-events-none absolute -right-1 -top-3 select-none font-display text-6xl font-extrabold leading-none text-mint" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-mint text-softemerald transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                  <Icon icon={stage.icon} className="h-5 w-5" />
                </span>
                <h3 className="relative mt-4 font-display text-[15px] font-extrabold text-ink">{stage.title}</h3>
                <p className="relative mt-1.5 text-[13px] leading-relaxed text-muted">{stage.text}</p>
                {index < RESCUE_STAGES.length - 1 ? (
                  <span className="absolute bottom-4 right-4 text-emerald/40" aria-hidden="true">
                    <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
                  </span>
                ) : null}
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Verified welfare organizations */}
      <section className="section relative overflow-hidden bg-graphite">
        <div className="pointer-events-none absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-mint blur-3xl" aria-hidden="true" />
        <div className="container-x relative grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div className="min-w-0">
            <SectionHeading
              eyebrow="Verified welfare organizations"
              title="Food only goes to organizations we have checked."
              description="Trust is the whole product. Donors share their address and food with organizations that passed admin review, and every collection is confirmed with a one-time code."
            />
            <Reveal delay={0.06} className="mt-7 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2.5 rounded-2xl border border-emerald-100 bg-mint/70 px-4 py-3 text-sm font-bold text-softemerald">
                <Icon icon={faShieldHalved} className="h-5 w-5 text-emerald" />
                {stats.approvedOrganizations > 0
                  ? `${formatNumber(stats.approvedOrganizations)} organizations verified so far`
                  : 'Verification is open for welfare organizations'}
              </span>
              <span className="inline-flex items-center gap-2 text-sm font-medium text-muted">
                <Icon icon={faLock} className="h-4 w-4 text-emerald" />
                Exact pickup addresses are never public
              </span>
            </Reveal>
            <Reveal delay={0.1} className="mt-7">
              <Button href="/register/welfare" variant="dark">
                Register your organization
                <Icon icon={faArrowRight} className="h-4 w-4" />
              </Button>
            </Reveal>
          </div>
          <Reveal stagger className="grid gap-4">
            {VERIFICATION_STEPS.map((step, index) => (
              <article key={step.title} className="card card-hover flex gap-4 p-5 sm:p-6">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest text-white shadow-lift">
                  <Icon icon={step.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald">Step {index + 1}</p>
                  <h3 className="mt-1 font-display text-[17px] font-extrabold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.text}</p>
                </div>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      <AiFeatures />

      {/* Benefits for both sides */}
      <section className="section bg-graphite">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="Built for both sides of the handover"
            title="One platform. Clear value for donors and organizations."
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <Reveal className="card card-hover overflow-hidden">
              <div className="relative h-36 overflow-hidden bg-emerald-50">
                <Image src="/images/rations.jpg" alt="Packed food rations ready for donation" fill sizes="(max-width: 1024px) 92vw, 560px" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/70 via-forest-900/10 to-transparent" aria-hidden="true" />
                <div className="absolute bottom-4 left-5 right-5 flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-graphite text-softemerald shadow-soft">
                    <Icon icon={faUtensils} className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-white">For donors</h3>
                    <p className="text-[13px] text-emerald-50/90">Restaurants, caterers, hotels, bakeries and households</p>
                  </div>
                </div>
              </div>
              <div className="p-6 sm:p-7">
                <ul className="space-y-3">
                  {DONOR_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/85">
                      <Icon icon={faCircleCheck} className="mt-1 h-4 w-4 shrink-0 text-emerald" />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <Button href="/register/donor" className="mt-7 w-full sm:w-auto">
                  Start donating
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </Button>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="card card-hover overflow-hidden">
              <div className="relative h-36 overflow-hidden bg-emerald-50">
                <Image src="/images/fruits.jpg" alt="Fresh fruit collected for community distribution" fill sizes="(max-width: 1024px) 92vw, 560px" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/70 via-forest-900/10 to-transparent" aria-hidden="true" />
                <div className="absolute bottom-4 left-5 right-5 flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-graphite text-softemerald shadow-soft">
                    <Icon icon={faBuilding} className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-white">For welfare organizations</h3>
                    <p className="text-[13px] text-emerald-50/90">Charities, community kitchens and relief teams</p>
                  </div>
                </div>
              </div>
              <div className="p-6 sm:p-7">
                <ul className="space-y-3">
                  {ORG_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/85">
                      <Icon icon={faCircleCheck} className="mt-1 h-4 w-4 shrink-0 text-emerald" />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <Button href="/register/welfare" variant="dark" className="mt-7 w-full sm:w-auto">
                  Register your organization
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </Button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Community across Karachi (real areas, no invented testimonials) */}
      <section className="section relative overflow-hidden bg-canvas">
        <div className="pointer-events-none absolute -right-32 top-20 h-80 w-80 rounded-full bg-mint blur-3xl" aria-hidden="true" />
        <div className="container-x relative">
          <SectionHeading
            align="center"
            eyebrow="One city, one community"
            title="Built for every Karachi neighbourhood."
            description="From Clifton to Korangi, donors list surplus where they are and verified organizations collect close to the communities they serve."
          />
          <Reveal stagger className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {COMMUNITY_ROLES.map((role) => (
              <article key={role.title} className="group card card-hover p-6">
                <span className="icon-tile transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                  <Icon icon={role.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-[16px] font-extrabold leading-snug text-ink">{role.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{role.text}</p>
              </article>
            ))}
          </Reveal>
          <Reveal className="card mt-6 p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2.5 font-display text-[16px] font-extrabold text-ink">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-softemerald">
                  <Icon icon={faLocationDot} className="h-4 w-4" />
                </span>
                Areas covered across Karachi
              </h3>
              <Link href="/available-food" className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald transition hover:text-softemerald">
                See food near you
                <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
              </Link>
            </div>
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Karachi areas covered by FoodBridge">
              {AREA_NAMES.map((area) => (
                <li key={area}>
                  <Link
                    href={`/available-food?area=${encodeURIComponent(area)}`}
                    className="chip transition hover:border-emerald/40 hover:bg-mint active:scale-[0.97]"
                  >
                    <Icon icon={faLocationDot} className="h-3 w-3 text-emerald" />
                    {area}
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Social impact band */}
      <section className="fb-shine relative overflow-hidden border-y border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 py-16 text-white sm:py-20">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{ backgroundImage: 'radial-gradient(rgba(244,240,231,0.15) 1px, transparent 1px)', backgroundSize: '26px 26px' }}
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-fresh/25 blur-3xl" aria-hidden="true" />
        <div className="container-x relative grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <Reveal>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-50/80">
              <Icon icon={faRecycle} className="h-4 w-4" />
              Social impact
            </span>
            <h2 className="mt-4 text-balance font-display text-[34px] font-extrabold leading-[1.05] tracking-tight text-white sm:text-[48px]">
              Every rescued tray is a small win for the city.
            </h2>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-emerald-50/85">
              Less food in landfill means fewer greenhouse gases. More food in community kitchens means fewer empty
              plates. FoodBridge measures both sides of that story using real pickup records.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button href="/impact" variant="white" className="w-full sm:w-auto">
                Explore the impact page
                <Icon icon={faArrowRight} className="h-4 w-4" />
              </Button>
              <Button href="/about" variant="ghost" className="w-full border border-white/25 text-white hover:bg-white/10 sm:w-auto">
                Our commitment to food safety
              </Button>
            </div>
          </Reveal>
          <Reveal stagger className="grid grid-cols-2 gap-4">
            {[
              { value: stats.completedDonations, suffix: '', label: 'Completed donations' },
              { value: stats.mealsDistributed, suffix: '+', label: 'Meals rescued' },
              { value: stats.verifiedPickups, suffix: '', label: 'Verified pickups' },
              { value: stats.totalListed, suffix: '', label: 'Donations listed in total' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-3xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:bg-white/[0.1] sm:p-6"
              >
                <p className="num font-display text-3xl font-extrabold text-white sm:text-4xl">
                  <CountUp value={item.value} suffix={item.suffix} />
                </p>
                <p className="mt-1.5 text-sm font-medium text-emerald-50/85">{item.label}</p>
              </div>
            ))}
            <p className="col-span-2 text-xs leading-relaxed text-emerald-50/60">
              Current totals from the FoodBridge database, counted from real donation and pickup records.
            </p>
          </Reveal>
        </div>
      </section>


      {/* Spotlights: the three roles, with real aggregates only */}
      <section className="section bg-graphite" aria-label="Who FoodBridge serves">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="Spotlights"
            title="Three roles. One bridge."
            description="No invented testimonials — just what each role does on FoodBridge, and the live totals behind it."
          />
          <Reveal stagger className="mt-12 grid gap-5 lg:grid-cols-3">
            {[
              {
                image: '/images/rations.jpg',
                alt: 'Packed food rations ready for donation',
                role: 'Donors',
                headline: 'Surplus becomes supper.',
                text: 'Restaurants, caterers, bakeries and households list what would otherwise be thrown away, choose who collects, and track every verified pickup.',
                stat: stats.activeDonors,
                statLabel: 'donors active in the last 90 days',
                href: '/register/donor',
                cta: 'Become a donor',
              },
              {
                image: '/images/fruits.jpg',
                alt: 'Fresh fruit collected for community distribution',
                role: 'Welfare organizations',
                headline: 'Verified hands, trusted kitchens.',
                text: 'Admin-reviewed organizations request live donations, collect with a one-time code, and record distribution for their own reports.',
                stat: stats.approvedOrganizations,
                statLabel: 'organizations verified by FoodBridge',
                href: '/register/welfare',
                cta: 'Register your organization',
              },
              {
                image: '/images/cooked.jpg',
                alt: 'Freshly cooked food ready to be shared',
                role: 'Volunteers',
                headline: 'The last mile, carried with care.',
                text: 'Volunteer riders collect accepted donations and deliver them to welfare organizations, with every handover confirmed by code.',
                stat: stats.verifiedPickups,
                statLabel: 'pickups verified by one-time code',
                href: '/register/volunteer',
                cta: 'Volunteer with us',
              },
            ].map((card) => (
              <article key={card.role} className="group card card-hover flex flex-col overflow-hidden">
                <div className="relative h-44 overflow-hidden bg-charcoal">
                  <Image src={card.image} alt={card.alt} fill sizes="(max-width: 1024px) 92vw, 400px" className="object-cover transition duration-500 group-hover:scale-[1.04]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-900/85 via-forest-900/15 to-transparent" aria-hidden="true" />
                  <p className="absolute bottom-4 left-5 text-[11px] font-bold uppercase tracking-[0.24em] text-mint">{card.role}</p>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-xl font-extrabold text-ivory">{card.headline}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{card.text}</p>
                  <p className="mt-5 border-t border-line pt-4">
                    <span className="num font-display text-3xl font-extrabold text-gold">
                      <CountUp value={card.stat} />
                    </span>
                    <span className="mt-0.5 block text-xs font-medium text-muted">{card.statLabel}</span>
                  </p>
                  <Button href={card.href} variant="outline" className="mt-5 w-full">
                    {card.cta}
                    <Icon icon={faArrowRight} className="h-4 w-4" />
                  </Button>
                </div>
              </article>
            ))}
          </Reveal>
          <p className="mt-6 text-center text-sm text-muted">
            Want the numbers behind the mission?{' '}
            <Link href="/transparency" className="link">
              See our transparency page
            </Link>
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="section scroll-mt-24 bg-canvas">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="Questions, answered"
            title="Frequently asked questions"
            description="Everything you need to know before your first donation or request. Still unsure? Ask the AI assistant or contact our team."
          />
          <Reveal className="mt-10">
            <Faq items={PUBLIC_FAQ} />
          </Reveal>
          <p className="mt-7 text-center text-sm text-muted">
            Need more help?{' '}
            <Link href="/contact" className="link">
              Contact the FoodBridge team
            </Link>
          </p>
        </div>
      </section>

      <InstallSection />

      <FinalCta />
    </>
  );
}
