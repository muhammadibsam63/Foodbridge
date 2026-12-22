import { ArrowRight, BarChart3, Building2, HeartHandshake, MapPin, PackageCheck, PieChart, TrendingUp, Users } from 'lucide-react';
import { getCategoryDistribution, getMonthlyTrend, getPublicStats, getStatusDistribution, getAreaDistribution } from '@/services/analyticsService';
import { STATUS_META, unitLabel } from '@/lib/constants';
import { formatNumber } from '@/utils/format';
import CountUp from '@/components/anim/CountUp';
import Reveal from '@/components/anim/Reveal';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { CategoryDonut, DonationTrendChart, StatusBarChart } from '@/components/charts/Charts';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Impact',
  description: 'Live impact metrics from FoodBridge: completed donations, food distributed, participating organizations and monthly trends in Karachi.',
};

const STATUS_ORDER = ['available', 'requested', 'accepted', 'ready_for_pickup', 'picked_up', 'completed', 'cancelled', 'expired', 'rejected'];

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
    { icon: PackageCheck, label: 'Donations completed', value: stats.completedDonations, suffix: '', note: 'Verified pickups closed by welfare organizations' },
    { icon: HeartHandshake, label: 'Meals distributed', value: stats.mealsDistributed, suffix: '+', note: 'Servings in completed donations' },
    { icon: Building2, label: 'Participating organizations', value: stats.participatingOrganizations, suffix: '', note: `${stats.approvedOrganizations} approved by admin review` },
    { icon: Users, label: 'Active donors', value: stats.activeDonors, suffix: '', note: 'Donors with activity in the last 90 days' },
  ];

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-x py-14 text-center sm:py-16">
          <Reveal className="mx-auto max-w-2xl">
            <span className="eyebrow justify-center">Impact</span>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-[48px] sm:leading-[1.1]">
              Measured impact, from real pickups.
            </h1>
            <p className="mt-4 text-[16px] leading-relaxed text-muted">
              Every number on this page comes from the FoodBridge database: completed donations, quantities distributed,
              participating organizations and active donors across Karachi.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-canvas py-12">
        <div className="container-x">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card, index) => (
              <Reveal key={card.label} delay={index * 0.05} className="card p-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted">{card.label}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-forest">
                    <card.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <p className="num mt-4 font-display text-[34px] font-extrabold leading-none text-ink">
                  <CountUp value={card.value} suffix={card.suffix} />
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted">{card.note}</p>
              </Reveal>
            ))}
          </div>

          {stats.distributedByUnit.length ? (
            <Reveal className="card mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 p-5">
              <span className="text-sm font-bold text-ink">Food quantities distributed</span>
              {stats.distributedByUnit.map((item) => (
                <span key={item.unit} className="text-sm text-muted">
                  <span className="num font-semibold text-forest">{formatNumber(item.total, 1)}</span> {unitLabel(item.unit)}
                </span>
              ))}
            </Reveal>
          ) : null}

          <div className="mt-10 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
            <Reveal className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                    <TrendingUp className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                    Monthly donation trend
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">Donations listed and completed, last 6 months</p>
                </div>
              </div>
              {hasChartData ? (
                <div className="mt-5">
                  <DonationTrendChart data={monthly} height={300} />
                </div>
              ) : (
                <EmptyState className="mt-5 border-0 bg-canvas" icon={BarChart3} title="No donation activity yet" description="The monthly trend appears as soon as donations are listed and completed." />
              )}
            </Reveal>

            <Reveal delay={0.08} className="card p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <PieChart className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                Food categories
              </h2>
              <p className="mt-0.5 text-xs text-muted">Share of listings by category</p>
              {categoryData.length ? (
                <div className="mt-4">
                  <CategoryDonut data={categoryData} height={300} />
                </div>
              ) : (
                <EmptyState className="mt-5 border-0 bg-canvas" icon={PieChart} title="No categories yet" description="Category distribution appears after the first donation is listed." />
              )}
            </Reveal>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Reveal className="card p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <BarChart3 className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                Donation status
              </h2>
              <p className="mt-0.5 text-xs text-muted">Where donations stand across the lifecycle</p>
              {statusData.length ? (
                <div className="mt-4">
                  <StatusBarChart data={statusData} height={Math.max(260, statusData.length * 46)} />
                </div>
              ) : (
                <EmptyState className="mt-5 border-0 bg-canvas" icon={BarChart3} title="No status data yet" description="Status distribution appears after the first donation is listed." />
              )}
            </Reveal>

            <Reveal delay={0.08} className="card p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <MapPin className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                Most active areas
              </h2>
              <p className="mt-0.5 text-xs text-muted">Donations listed by pickup area in Karachi</p>
              {areas.length ? (
                <ul className="mt-5 space-y-3">
                  {areas.slice(0, 7).map((area, index) => {
                    const max = areas[0].donations || 1;
                    return (
                      <li key={area.area}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="flex items-center gap-2 font-medium text-ink">
                            <span className="num flex h-6 w-6 items-center justify-center rounded-lg bg-canvas text-xs font-bold text-muted">{index + 1}</span>
                            {area.area}
                          </span>
                          <span className="num text-xs text-muted">
                            <span className="font-semibold text-ink">{area.donations}</span> listed · {area.completed} completed
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas">
                          <div className="h-full rounded-full bg-emerald" style={{ width: `${Math.max(6, Math.round((area.donations / max) * 100))}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState className="mt-5 border-0 bg-canvas" icon={MapPin} title="No area data yet" description="Area activity appears after the first donation is listed." />
              )}
            </Reveal>
          </div>

          <Reveal className="mt-10 flex flex-col items-start justify-between gap-5 rounded-3xl border border-emerald-100 bg-mint/70 p-7 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-xl font-extrabold text-ink">Want to add to these numbers?</h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink/70">
                List surplus food from your kitchen or register your welfare organization to collect it.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/register/donor">
                Donate Food
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button href="/register/welfare" variant="outline">
                Register Organization
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
