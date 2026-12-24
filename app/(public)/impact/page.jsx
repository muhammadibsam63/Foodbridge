import {
  faArrowRight,
  faArrowTrendUp,
  faBuilding,
  faChartColumn,
  faChartPie,
  faCircleCheck,
  faHandHoldingHeart,
  faLocationDot,
  faQrcode,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { getCategoryDistribution, getMonthlyTrend, getPublicStats, getStatusDistribution, getAreaDistribution } from '@/services/analyticsService';
import { STATUS_META, unitLabel } from '@/lib/constants';
import { formatNumber } from '@/utils/format';
import CountUp from '@/components/anim/CountUp';
import Reveal from '@/components/anim/Reveal';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import PageHero from '@/components/public/PageHero';
import { CategoryDonut, DonationTrendChart, StatusBarChart } from '@/components/charts/Charts';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Impact',
  description: 'Live impact metrics from FoodBridge: completed donations, food distributed, participating organizations and monthly trends in Karachi.',
};

const STATUS_ORDER = ['available', 'requested', 'accepted', 'ready_for_pickup', 'picked_up', 'completed', 'cancelled', 'expired', 'rejected'];

function ChartCard({ icon, title, subtitle, children, delay = 0, className = '' }) {
  return (
    <Reveal delay={delay} className={`card min-w-0 overflow-hidden p-6 shadow-card sm:p-7 ${className}`}>
      <div className="flex items-start gap-3.5">
        <span className="icon-tile">
          <Icon icon={icon} className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-extrabold leading-tight text-ink">{title}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{subtitle}</p>
        </div>
      </div>
      {children}
    </Reveal>
  );
}

export default async function ImpactPage() {
  const [stats, monthly, categories, statuses, areas] = await Promise.all([
    getPublicStats(),
    getMonthlyTrend({ months: 6 }),
    getCategoryDistribution(),
    getStatusDistribution(),
    getAreaDistribution(),
  ]);

  const hasChartData = monthly.some((m) => m.donations > 0);
  const statusData = STATUS_ORDER.map((status) => ({
    name: STATUS_META[status]?.label || status,
    count: statuses.find((s) => s.status === status)?.count || 0,
  })).filter((row) => row.count > 0);
  const categoryData = categories.map((c) => ({ name: c.label, value: c.count }));

  const cards = [
    { icon: faCircleCheck, label: 'Donations completed', value: stats.completedDonations, suffix: '', note: 'Verified pickups closed by welfare organizations' },
    { icon: faHandHoldingHeart, label: 'Meals distributed', value: stats.mealsDistributed, suffix: '+', note: 'Servings in completed donations' },
    { icon: faBuilding, label: 'Participating organizations', value: stats.participatingOrganizations, suffix: '', note: `${stats.approvedOrganizations} approved by admin review` },
    { icon: faUsers, label: 'Active donors', value: stats.activeDonors, suffix: '', note: 'Donors with activity in the last 90 days' },
  ];

  return (
    <>
      <PageHero
        align="center"
        eyebrow="Impact"
        title={
          <>
            Measured impact, <span className="text-emerald">from real pickups.</span>
          </>
        }
        description="Every number on this page comes from the FoodBridge database: completed donations, quantities distributed, participating organizations and active donors across Karachi."
      >
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <span className="chip px-4 py-2 text-[13px]">
            <span className="h-2 w-2 animate-pulseSoft rounded-full bg-emerald" aria-hidden="true" />
            Live from the FoodBridge database
          </span>
          <span className="chip px-4 py-2 text-[13px]">
            <Icon icon={faQrcode} className="h-3.5 w-3.5 text-emerald" />
            <span className="num font-bold text-softemerald">{formatNumber(stats.verifiedPickups)}</span> verified pickups
          </span>
          <span className="chip px-4 py-2 text-[13px]">
            <Icon icon={faChartColumn} className="h-3.5 w-3.5 text-emerald" />
            <span className="num font-bold text-softemerald">{formatNumber(stats.totalListed)}</span> donations listed in total
          </span>
        </div>
      </PageHero>

      <section className="bg-canvas py-12 sm:py-14">
        <div className="container-x">
          <Reveal stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <article key={card.label} className="group card card-hover relative overflow-hidden p-6">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-goldmuted via-gold to-emeralddeep opacity-0 transition duration-300 group-hover:opacity-100" aria-hidden="true" />
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold leading-snug text-muted">{card.label}</span>
                  <span className="icon-tile h-10 w-10 shrink-0 rounded-xl transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                    <Icon icon={card.icon} className="h-[18px] w-[18px]" />
                  </span>
                </div>
                <p className="num mt-5 font-display text-4xl font-extrabold leading-none tracking-tight text-ink">
                  <CountUp value={card.value} suffix={card.suffix} />
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-muted">{card.note}</p>
              </article>
            ))}
          </Reveal>

          {stats.distributedByUnit.length ? (
            <Reveal className="card mt-4 flex flex-wrap items-center gap-x-3 gap-y-3 p-5 sm:px-6">
              <span className="mr-2 font-display text-sm font-extrabold text-ink">Food quantities distributed</span>
              {stats.distributedByUnit.map((item) => (
                <span key={item.unit} className="chip px-3.5 py-1.5 text-[13px]">
                  <span className="num font-extrabold text-softemerald">{formatNumber(item.total, 1)}</span>
                  {unitLabel(item.unit)}
                </span>
              ))}
            </Reveal>
          ) : null}

          <div className="mt-6 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <ChartCard icon={faArrowTrendUp} title="Monthly donation trend" subtitle="Donations listed and completed, last 6 months">
              {hasChartData ? (
                <div className="mt-5 min-w-0">
                  <DonationTrendChart data={monthly} height={300} />
                </div>
              ) : (
                <EmptyState
                  className="mt-5 border-0 bg-canvas"
                  icon={faChartColumn}
                  title="No donation activity yet"
                  description="The monthly trend appears as soon as donations are listed and completed."
                  action={
                    <Button href="/register/donor" size="sm">
                      Donate Food
                      <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
                    </Button>
                  }
                />
              )}
            </ChartCard>

            <ChartCard icon={faChartPie} title="Food categories" subtitle="Share of listings by category" delay={0.06}>
              {categoryData.length ? (
                <div className="mt-4 min-w-0">
                  <CategoryDonut data={categoryData} height={300} />
                </div>
              ) : (
                <EmptyState
                  className="mt-5 border-0 bg-canvas"
                  icon={faChartPie}
                  title="No categories yet"
                  description="Category distribution appears after the first donation is listed."
                />
              )}
            </ChartCard>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <ChartCard icon={faChartColumn} title="Donation status" subtitle="Where donations stand across the lifecycle">
              {statusData.length ? (
                <div className="mt-4 min-w-0">
                  <StatusBarChart data={statusData} height={Math.max(260, statusData.length * 46)} />
                </div>
              ) : (
                <EmptyState
                  className="mt-5 border-0 bg-canvas"
                  icon={faChartColumn}
                  title="No status data yet"
                  description="Status distribution appears after the first donation is listed."
                />
              )}
            </ChartCard>

            <ChartCard icon={faLocationDot} title="Most active areas" subtitle="Donations listed by pickup area in Karachi" delay={0.06}>
              {areas.length ? (
                <ul className="mt-6 space-y-4">
                  {areas.slice(0, 7).map((area, index) => {
                    const max = areas[0].donations || 1;
                    return (
                      <li key={area.area}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="flex min-w-0 items-center gap-2.5 font-semibold text-ink">
                            <span
                              className={`num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                                index === 0 ? 'bg-forest text-white' : 'bg-mint text-softemerald'
                              }`}
                            >
                              {index + 1}
                            </span>
                            <span className="truncate">{area.area}</span>
                          </span>
                          <span className="num shrink-0 text-xs text-muted">
                            <span className="font-bold text-ink">{area.donations}</span> listed · {area.completed} completed
                          </span>
                        </div>
                        <div className="ml-[38px] mt-2 h-2 overflow-hidden rounded-full bg-soft">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-forest to-fresh transition-[width] duration-700"
                            style={{ width: `${Math.max(6, Math.round((area.donations / max) * 100))}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState
                  className="mt-5 border-0 bg-canvas"
                  icon={faLocationDot}
                  title="No area data yet"
                  description="Area activity appears after the first donation is listed."
                />
              )}
            </ChartCard>
          </div>

          <Reveal className="relative mt-10 overflow-hidden rounded-[32px] bg-forest p-7 text-white shadow-lift sm:p-9">
            <div
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{ backgroundImage: 'radial-gradient(rgba(244,240,231,0.15) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
              aria-hidden="true"
            />
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">Want to add to these numbers?</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-emerald-50/85">
                  List surplus food from your kitchen or register your welfare organization to collect it. Every verified
                  pickup moves these totals.
                </p>
              </div>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
                <Button href="/register/donor" variant="white" size="lg" className="w-full sm:w-auto">
                  Donate Food
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </Button>
                <Button href="/register/welfare" variant="ghost" size="lg" className="w-full border border-white/25 text-white hover:bg-white/10 sm:w-auto">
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
