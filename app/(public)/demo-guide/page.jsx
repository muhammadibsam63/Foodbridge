import Link from 'next/link';
import {
  faArrowRight,
  faBoxesStacked,
  faCircleCheck,
  faClipboardCheck,
  faCrown,
  faFlask,
  faHandHoldingHeart,
  faKey,
  faPeopleGroup,
  faQrcode,
  faRotateLeft,
  faShieldHalved,
  faTruckFast,
  faUserCheck,
  faUtensils,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import PageHero from '@/components/public/PageHero';
import SectionHeading from '@/components/public/SectionHeading';
import { isPublicDemoMode } from '@/lib/demoMode';
import { DEMO_PASSWORD, DEMO_ROLE_ACCOUNTS } from '@/components/demo/demoAccounts';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Demo Guide',
  description:
    'FoodBridge demo guide: the four demo roles, the step-by-step food rescue journey, presentation scenarios and how to reset demo data.',
};

const ROLE_ICONS = {
  admin: faCrown,
  donor: faHandHoldingHeart,
  welfare: faPeopleGroup,
  volunteer: faTruckFast,
};

const ROLE_POINTS = {
  admin: ['Verify welfare organizations', 'Watch every donation, pickup and distribution', 'Reset the demo data before each presentation'],
  donor: ['List surplus food with quantity and pickup window', 'See requests from verified organizations', 'Accept one request and share the pickup code'],
  welfare: ['Browse available food near your area', 'Request food and track the pickup', 'Verify the code and record the distribution'],
  volunteer: ['See assigned collection tasks', 'Collect food from the donor', 'Deliver it and confirm the handover'],
};

const JOURNEY = [
  {
    icon: faUtensils,
    step: 'Step 1 · Donor',
    title: 'Donor lists surplus food',
    text: 'Sign in as the Donor and add a donation: food item, quantity, preparation time and pickup window. Safety rules check the listing before it goes live.',
  },
  {
    icon: faPeopleGroup,
    step: 'Step 2 · Welfare',
    title: 'Welfare organization requests it',
    text: 'Sign in as the Welfare Organization, browse available food and send a request for the donation you just listed.',
  },
  {
    icon: faCircleCheck,
    step: 'Step 3 · Donor',
    title: 'Donor accepts the request',
    text: 'Back as the Donor, accept the request. Only now is the exact pickup address shared, together with a one-time pickup code.',
  },
  {
    icon: faTruckFast,
    step: 'Step 4 · Volunteer',
    title: 'Volunteer collects and delivers',
    text: 'Sign in as the Volunteer to see the assigned task, collect the food from the donor and deliver it to the organization.',
  },
  {
    icon: faQrcode,
    step: 'Step 5 · Welfare',
    title: 'Pickup is verified with the code',
    text: 'The Welfare Organization confirms the handover with the one-time code or QR, so every pickup is proven, not assumed.',
  },
  {
    icon: faBoxesStacked,
    step: 'Step 6 · Distribution',
    title: 'Distribution is recorded',
    text: 'The organization records how the food was distributed. The meals now count toward the public impact numbers.',
  },
  {
    icon: faShieldHalved,
    step: 'Step 7 · Admin',
    title: 'Admin sees the full picture',
    text: 'Sign in as Admin to see the donation, request, pickup and distribution in one command center, with analytics and activity logs.',
  },
];

const SCENARIOS = [
  {
    label: 'Scenario A',
    title: 'The complete rescue journey',
    text: 'Follow the seven steps above from a new donation to a recorded distribution. Best for a full product walkthrough.',
    time: 'About 8–10 minutes',
  },
  {
    label: 'Scenario B',
    title: 'Organization verification',
    text: 'As Admin, open Organization Verification and approve a pending welfare organization. Then sign in as that organization and request food — only verified organizations can.',
    time: 'About 3 minutes',
  },
  {
    label: 'Scenario C',
    title: 'Pickup verification',
    text: 'Use a seeded accepted donation. Show the one-time pickup code on the donor side, then verify it on the welfare side. Try a wrong code first to show the error handling.',
    time: 'About 3 minutes',
  },
  {
    label: 'Scenario D',
    title: 'Impact and analytics',
    text: 'As Admin, open Analytics and Reports. Show meals rescued, active donations and distributions, then open the public Impact page to show what visitors see.',
    time: 'About 3 minutes',
  },
];

export default function DemoGuidePage() {
  const demoOn = isPublicDemoMode();

  return (
    <div>
      <PageHero
        eyebrow="Demo Guide"
        title="Present FoodBridge with confidence"
        description="Four ready-made roles, one complete food rescue journey and four short scenarios. Everything here runs on presentation data only — real production data is never touched."
      >
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button href="/login" size="lg">
            <Icon icon={faKey} className="h-4 w-4" />
            Open demo login
          </Button>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
              demoOn ? 'border-[#B7791F]/40 bg-[#E8F7EF] text-[#96690F]' : 'border-line bg-graphite text-muted'
            }`}
          >
            <Icon icon={faFlask} className="h-3.5 w-3.5" />
            {demoOn ? 'Demo mode is ON in this environment' : 'Demo mode is OFF in this environment'}
          </span>
        </div>
      </PageHero>

      {/* Roles */}
      <section className="section">
        <div className="container-x">
          <SectionHeading
            eyebrow="The four roles"
            title="One account for every side of the journey"
            description="Each role has its own dashboard. Sign in with one tap from the login page, or type the email and password yourself."
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {DEMO_ROLE_ACCOUNTS.map((account) => (
              <article key={account.role} className="card card-hover flex flex-col p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-forest via-emerald to-fresh text-white shadow-[0_10px_20px_-8px_rgba(18,134,90,0.8)]">
                  <Icon icon={ROLE_ICONS[account.role]} className="h-[22px] w-[22px]" />
                </span>
                <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-ink">{account.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{account.description}</p>
                <ul className="mt-4 space-y-2 text-sm text-ink/90">
                  {ROLE_POINTS[account.role].map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 space-y-1 rounded-xl border border-line bg-soft/70 px-3.5 py-3 text-[13px]">
                  <p className="break-all font-semibold text-ink">{account.email}</p>
                  <p className="text-muted">
                    Password:{' '}
                    <span className="font-semibold text-ink">{demoOn ? DEMO_PASSWORD : 'shown in the demo environment'}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-emerald-100 bg-mint/70 px-5 py-4 text-sm leading-relaxed text-softemerald sm:flex-row sm:items-center">
            <Icon icon={faUserCheck} className="h-5 w-5 shrink-0" />
            <p>
              <strong>How demo login works:</strong> open the login page and tap a role card — it fills the form and
              signs you in. To switch roles during a presentation, sign out from the profile menu and tap the next
              card. These accounts exist only in the isolated demo database.
            </p>
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="section-tight border-y border-line bg-graphite">
        <div className="container-x">
          <SectionHeading
            eyebrow="Step by step"
            title="The complete journey, in order"
            description="Donor → Welfare → Volunteer → Distribution → Admin. Follow these steps and the whole platform explains itself."
          />
          <ol className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {JOURNEY.map((item) => (
              <li key={item.step} className="card card-hover p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mint text-softemerald">
                    <Icon icon={item.icon} className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald">{item.step}</span>
                </div>
                <h3 className="mt-4 font-display text-[17px] font-extrabold tracking-tight text-ink">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p>
              </li>
            ))}
            <li className="flex flex-col justify-center rounded-3xl bg-gradient-to-br from-forest-900 via-forest to-emerald p-6 text-white shadow-lift">
              <Icon icon={faClipboardCheck} className="h-7 w-7 text-emerald-50" />
              <h3 className="mt-3 font-display text-lg font-extrabold tracking-tight">That is the full loop</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-emerald-50/85">
                Surplus food becomes verified meals, and every step is recorded. Reset the data and run it again for
                the next audience.
              </p>
              <Link
                href="/login"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-white transition hover:gap-2.5"
              >
                Start the journey <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
              </Link>
            </li>
          </ol>
        </div>
      </section>

      {/* Scenarios */}
      <section className="section">
        <div className="container-x">
          <SectionHeading
            eyebrow="Presentation scenarios"
            title="Pick the story that fits your audience"
            description="Four ready-made flows. Run one, or combine them for a longer session."
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {SCENARIOS.map((scenario) => (
              <article key={scenario.label} className="card card-hover p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-mint px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-softemerald">
                    {scenario.label}
                  </span>
                  <span className="text-xs font-semibold text-muted">{scenario.time}</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-extrabold tracking-tight text-ink">{scenario.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{scenario.text}</p>
              </article>
            ))}
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#B7791F]/30 bg-[#E8F7EF] p-6 sm:p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FBF3E2] text-[#96690F]">
                <Icon icon={faRotateLeft} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-ink">Reset before every presentation</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Sign in as Admin and open <strong className="text-ink">Demo Controls</strong> in the sidebar. One
                click on <strong className="text-ink">Reset demo data</strong> restores the original presentation
                data, so every audience sees the same clean starting point.
              </p>
            </div>
            <div className="rounded-3xl border border-line bg-graphite p-6 shadow-card sm:p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mint text-softemerald">
                <Icon icon={faShieldHalved} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-ink">Production stays untouched</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                The demo runs on its own isolated database. Donations you create, requests you accept and data you
                reset here never change real FoodBridge records.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
