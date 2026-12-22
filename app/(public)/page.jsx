import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  HeartHandshake,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import Donation from '@/models/Donation';
import DonorProfile from '@/models/DonorProfile';
import { expireStaleDonations } from '@/lib/lifecycle';
import { getPublicStats } from '@/services/analyticsService';
import { publicDonation } from '@/lib/shapes';
import { PUBLIC_FAQ } from '@/components/public/faqItems';
import Hero from '@/components/public/Hero';
import HowItWorks from '@/components/public/HowItWorks';
import AiFeatures from '@/components/public/AiFeatures';
import Faq from '@/components/public/Faq';
import DonationCard from '@/components/public/DonationCard';
import Reveal from '@/components/anim/Reveal';
import CountUp from '@/components/anim/CountUp';
import Preloader from '@/components/anim/Preloader';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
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

export default async function HomePage() {
  await connectDB();
  await expireStaleDonations();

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
    { label: 'Meals rescued', value: stats.mealsDistributed, suffix: '+', note: 'servings in completed donations' },
    { label: 'Donations completed', value: stats.completedDonations, suffix: '', note: 'verified through pickup codes' },
    { label: 'Active donors', value: stats.activeDonors, suffix: '', note: 'donors active in the last 90 days' },
    { label: 'Participating organizations', value: stats.participatingOrganizations, suffix: '', note: `${stats.approvedOrganizations} verified by FoodBridge` },
  ];

  return (
    <>
      <Preloader />
      <Hero stats={stats} />

      {/* Impact metrics from live database records */}
      <section className="border-y border-line bg-white">
        <div className="container-x grid grid-cols-2 gap-x-6 gap-y-8 py-10 lg:grid-cols-4">
          {statItems.map((item, index) => (
            <Reveal key={item.label} delay={index * 0.05} className="min-w-0">
              <p className="num font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                <CountUp value={item.value} suffix={item.suffix} />
              </p>
              <p className="mt-1.5 text-sm font-semibold text-forest">{item.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.note}</p>
            </Reveal>
          ))}
        </div>
        <div className="container-x flex flex-wrap items-center justify-between gap-2 border-t border-line py-3.5 text-xs text-muted">
          <span>Live numbers from the FoodBridge database. Updates as donations are completed.</span>
          <Link href="/impact" className="inline-flex items-center gap-1 font-semibold text-emerald hover:text-forest">
            See the full impact report <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <HowItWorks />

      {/* Featured food donations */}
      <section className="bg-canvas py-20">
        <div className="container-x">
          <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <span className="eyebrow">Available now</span>
              <h2 className="mt-3 text-3xl font-extrabold sm:text-[38px] sm:leading-tight">Featured food donations</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-muted">
                Surplus food listed by donors in Karachi, ready for a verified welfare organization to collect.
              </p>
            </div>
            <Button href="/available-food" variant="outline">
              View all donations
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>

          {featured.length ? (
            <Reveal stagger className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((donation) => (
                <DonationCard key={donation._id} donation={donation} href={`/available-food/${donation._id}`} />
              ))}
            </Reveal>
          ) : (
            <EmptyState
              className="mt-10"
              icon={UtensilsCrossed}
              title="No live donations right now"
              description="When a donor lists surplus food in Karachi, it appears here with its pickup window and quantity. Check back soon or be the first to donate."
              action={<Button href="/register/donor">Donate Food</Button>}
            />
          )}
        </div>
      </section>

      {/* Mission */}
      <section className="bg-white py-20">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal className="relative order-2 lg:order-1">
            <div className="absolute -left-5 -top-5 h-32 w-32 rounded-3xl bg-mint" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[28px] border border-line bg-canvas shadow-card">
              <div className="relative aspect-[4/3.1]">
                <Image
                  src="/images/impact.jpg"
                  alt="Children smiling in a community FoodBridge supports through food donations"
                  fill
                  sizes="(max-width: 1024px) 92vw, 560px"
                  className="object-cover"
                />
              </div>
              <div className="flex items-center gap-3 bg-white px-5 py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
                  <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-sm leading-relaxed text-muted">
                  Every box collected is a meal that does not go to waste and a family that eats tonight.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal className="order-1 lg:order-2">
            <span className="eyebrow">Our mission in Karachi</span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-[38px] sm:leading-tight">
              Good food ends up in bins while neighbours go hungry. We built the bridge between them.
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-muted">
              Karachi&apos;s restaurants, hotels, caterers and households throw away edible surplus every day. At the same
              time, welfare organizations serving low-income communities struggle to find reliable food sources.
            </p>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              FoodBridge makes the handover simple, safe and accountable: structured listings, verified organizations,
              one-time pickup codes and a complete record of every donation.
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                { icon: MapPin, text: 'Built for Karachi neighbourhoods' },
                { icon: ShieldCheck, text: 'Verified organizations only' },
                { icon: Leaf, text: 'Less waste, more meals' },
                { icon: BadgeCheck, text: 'Every pickup verified' },
              ].map((item) => (
                <li key={item.text} className="flex items-center gap-2.5 rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm font-medium text-ink">
                  <item.icon className="h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                  {item.text}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button href="/about">Learn about FoodBridge</Button>
              <Button href="/impact" variant="ghost">
                See our impact
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <AiFeatures />

      {/* Benefits for both sides */}
      <section className="bg-white py-20">
        <div className="container-x">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">Built for both sides of the handover</span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-[38px] sm:leading-tight">One platform. Clear value for donors and organizations.</h2>
          </Reveal>
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <Reveal className="card overflow-hidden p-0">
              <div className="flex items-center gap-3 border-b border-line bg-emerald-50/60 px-6 py-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-white">
                  <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold">For donors</h3>
                  <p className="text-sm text-muted">Restaurants, caterers, hotels, bakeries and households</p>
                </div>
              </div>
              <div className="p-6">
                <ul className="space-y-3">
                  {DONOR_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/85">
                      <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-emerald" aria-hidden="true" />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <Button href="/register/donor" className="mt-6">
                  Start donating
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="card overflow-hidden p-0">
              <div className="flex items-center gap-3 border-b border-line bg-mint/50 px-6 py-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald text-white">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold">For welfare organizations</h3>
                  <p className="text-sm text-muted">Charities, community kitchens and relief teams</p>
                </div>
              </div>
              <div className="p-6">
                <ul className="space-y-3">
                  {ORG_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/85">
                      <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-emerald" aria-hidden="true" />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <Button href="/register/welfare" variant="dark" className="mt-6">
                  Register your organization
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Social impact band */}
      <section className="relative overflow-hidden bg-forest py-20 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
        <div className="container-x relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <Reveal>
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-mint">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Social impact
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight text-white sm:text-[40px]">
              Every rescued tray is a small win for the city.
            </h2>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-emerald-50/80">
              Less food in landfill means fewer greenhouse gases. More food in community kitchens means fewer empty
              plates. FoodBridge measures both sides of that story using real pickup records.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button href="/impact" variant="white">
                Explore the impact page
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button href="/about" variant="ghost" className="text-white hover:bg-white/10">
                Our commitment to food safety
              </Button>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="grid grid-cols-2 gap-4">
            {[
              { value: stats.completedDonations, suffix: '', label: 'Completed donations' },
              { value: stats.mealsDistributed, suffix: '+', label: 'Meals rescued' },
              { value: stats.activeDonors, suffix: '', label: 'Active donors' },
              { value: stats.verifiedPickups, suffix: '', label: 'Verified pickups' },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-sm">
                <p className="num font-display text-3xl font-extrabold text-white">
                  <CountUp value={item.value} suffix={item.suffix} />
                </p>
                <p className="mt-1.5 text-sm text-mint/85">{item.label}</p>
              </div>
            ))}
            <p className="col-span-2 text-xs text-emerald-50/55">
              Current totals from the FoodBridge database. {formatNumber(stats.totalListed)} donations listed in total.
            </p>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 bg-canvas py-20">
        <div className="container-x">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">Questions, answered</span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-[38px]">Frequently asked questions</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              Everything you need to know before your first donation or request. Still unsure? Ask the AI assistant or
              contact our team.
            </p>
          </Reveal>
          <Reveal className="mt-10">
            <Faq items={PUBLIC_FAQ} />
          </Reveal>
          <p className="mt-6 text-center text-sm text-muted">
            Need more help?{' '}
            <Link href="/contact" className="link">
              Contact the FoodBridge team
            </Link>
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-white pb-20 pt-4">
        <div className="container-x">
          <Reveal className="relative overflow-hidden rounded-[32px] border border-emerald-100 bg-mint px-6 py-12 text-center sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/60 blur-2xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-emerald-100 blur-3xl" aria-hidden="true" />
            <div className="relative mx-auto max-w-2xl">
              <span className="eyebrow justify-center">Start today</span>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-ink sm:text-[40px]">
                Have surplus food today? Turn it into hope tonight.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-ink/70">
                Join FoodBridge as a donor or register your welfare organization. It takes two minutes and costs nothing.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button href="/register/donor" size="lg">
                  Donate Food
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button href="/register/welfare" size="lg" variant="outline">
                  Register Organization
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
