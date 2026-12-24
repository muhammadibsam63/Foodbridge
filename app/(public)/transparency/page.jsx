import Link from 'next/link';
import {
  faArrowRight,
  faBuilding,
  faCircleCheck,
  faEye,
  faHandHoldingHeart,
  faLock,
  faQrcode,
  faScaleBalanced,
  faShieldHalved,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import CountUp from '@/components/anim/CountUp';
import Reveal from '@/components/anim/Reveal';
import PageHero from '@/components/public/PageHero';
import SectionHeading from '@/components/public/SectionHeading';
import FinalCta from '@/components/public/FinalCta';
import { getPublicStats } from '@/services/analyticsService';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Transparency',
  description:
    'How FoodBridge counts its impact: aggregate-only public numbers, verified pickups, and what we never publish.',
};

/*
 * Public transparency page. Aggregate numbers only — no names, no addresses,
 * no per-person data. Every figure comes from the same live stats service
 * that powers the homepage and impact page.
 */
export default async function TransparencyPage() {
  const stats = await getPublicStats();

  const totals = [
    { icon: faHandHoldingHeart, label: 'Meals distributed', value: stats.mealsDistributed, suffix: '+', note: 'Servings counted in completed donations only' },
    { icon: faCircleCheck, label: 'Donations completed', value: stats.completedDonations, suffix: '', note: 'Closed after a verified pickup and distribution record' },
    { icon: faQrcode, label: 'Verified pickups', value: stats.verifiedPickups, suffix: '', note: 'Handovers confirmed with a one-time code or QR' },
    { icon: faBuilding, label: 'Verified organizations', value: stats.approvedOrganizations, suffix: '', note: 'Approved by admin review before they can request food' },
    { icon: faUsers, label: 'Active donors', value: stats.activeDonors, suffix: '', note: 'Donors with activity in the last 90 days' },
    { icon: faEye, label: 'Donations listed', value: stats.totalListed, suffix: '', note: 'Every published listing, including ones still open' },
  ];

  const principles = [
    {
      icon: faScaleBalanced,
      title: 'Counted, never invented',
      text: 'Public totals are computed from donation and pickup records in the live database. If a number is small, we show the small number. There are no placeholder statistics anywhere on FoodBridge.',
    },
    {
      icon: faQrcode,
      title: 'Completion means verified',
      text: 'A donation only counts as completed after the one-time pickup code is confirmed and the receiving organization records distribution. Listed food is never counted as rescued food.',
    },
    {
      icon: faLock,
      title: 'Private stays private',
      text: 'Exact pickup addresses are shared only with the organization a donor accepts. Public pages show approximate areas and aggregate totals — never names, addresses or contact details of the people served.',
    },
    {
      icon: faShieldHalved,
      title: 'Honest about safety',
      text: 'FoodBridge runs timing and storage checks and shows donor-declared safety details, but it does not certify food as safe. Receiving organizations inspect every donation at handover.',
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="Transparency"
        title="Our numbers, and exactly how we count them."
        description="Aggregate-only totals from the live FoodBridge database — the same figures shown on the homepage and impact page, with the method spelled out."
      />

      <section className="section bg-obsidian" aria-label="Public totals">
        <div className="container-x">
          <Reveal stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {totals.map((item) => (
              <article key={item.label} className="card card-hover p-6">
                <span className="icon-tile">
                  <Icon icon={item.icon} className="h-5 w-5" />
                </span>
                <p className="num mt-4 font-display text-4xl font-extrabold tracking-tight text-gold">
                  <CountUp value={Number(item.value) || 0} suffix={item.suffix} />
                </p>
                <h2 className="mt-1.5 text-sm font-bold text-ivory">{item.label}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.note}</p>
              </article>
            ))}
          </Reveal>
          <p className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="h-2 w-2 rounded-full bg-softemerald" aria-hidden="true" />
            Live totals, refreshed from donation and pickup records. They change only when real activity happens.
          </p>
        </div>
      </section>

      <section className="section bg-graphite">
        <div className="container-x">
          <SectionHeading
            eyebrow="How we count"
            title="Four rules behind every public number."
            description="If a figure cannot be traced back to a verified record, it does not appear on this site."
          />
          <Reveal stagger className="mt-10 grid gap-4 sm:grid-cols-2">
            {principles.map((item, index) => (
              <article key={item.title} className="card card-hover p-6 sm:p-7">
                <p className="num font-display text-[13px] font-extrabold tracking-[0.3em] text-gold" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <span className="icon-tile mt-4">
                  <Icon icon={item.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-extrabold text-ivory">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.text}</p>
              </article>
            ))}
          </Reveal>

          <Reveal className="card mt-6 flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-7">
            <div className="min-w-0">
              <h3 className="font-display text-lg font-extrabold text-ivory">Want the deeper picture?</h3>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
                The impact page breaks these totals down by month, category, status and Karachi area — still
                aggregate-only, still counted from the same records.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Button href="/impact">
                View impact
                <Icon icon={faArrowRight} className="h-4 w-4" />
              </Button>
              <Button href="/privacy" variant="outline">
                Privacy policy
              </Button>
            </div>
          </Reveal>

          <p className="mt-6 text-sm text-muted">
            Questions about how a number is calculated?{' '}
            <Link href="/contact" className="link">
              Contact the FoodBridge team
            </Link>
            .
          </p>
        </div>
      </section>

      <FinalCta />
    </>
  );
}
