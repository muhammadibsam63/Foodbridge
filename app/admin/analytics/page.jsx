'use client';

import { useState } from 'react';
import {
  faArrowTrendUp,
  faChartColumn,
  faChartPie,
  faCircleCheck,
  faLocationDot,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useFetch } from '@/hooks/useFetch';
import { STATUS_META, categoryLabel } from '@/lib/constants';
import { formatNumber, formatQuantity } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { PageLoader } from '@/components/ui/Skeleton';
import { Input } from '@/components/ui/primitives';
import { CategoryDonut, DonationTrendChart, GroupedBarChart, StatusBarChart } from '@/components/charts/Charts';
import { DialogError, ErrorCard } from '../_shared';

function ChartCard({ title, subtitle, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
      {children}
    </section>
  );
}

export default function AdminAnalyticsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [applied, setApplied] = useState({ from: '', to: '' });
  const [rangeError, setRangeError] = useState('');

  const params = new URLSearchParams();
  if (applied.from) params.set('from', applied.from);
  if (applied.to) params.set('to', applied.to);
  const { data, loading, error, reload } = useFetch(`/api/admin/analytics${params.toString() ? `?${params.toString()}` : ''}`);

  function applyRange(event) {
    event.preventDefault();
    if (from && to && from > to) {
      setRangeError('The start date must be before or equal to the end date.');
      return;
    }
    setRangeError('');
    setApplied({ from, to });
  }

  function clearRange() {
    setFrom('');
    setTo('');
    setRangeError('');
    setApplied({ from: '', to: '' });
  }

  const hasRange = applied.from || applied.to;
  const byStatus = data?.totals?.byStatus || {};
  const listed = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const monthly = data?.monthly || [];
  const statusData = (data?.statuses || [])
    .map((s) => ({ name: STATUS_META[s.status]?.label || String(s.status).replaceAll('_', ' '), count: s.count }))
    .sort((a, b) => b.count - a.count);
  const categoryData = (data?.categories || []).map((c) => ({ name: c.label, value: c.count }));
  const areaData = data?.areas || [];
  const topOrganizations = data?.topOrganizations || [];

  return (
    <div>
      <PageHeader
        eyebrow="Analytics"
        title="Analytics"
        description="Charts built from live donation records. Filter by creation date to study a period. Completion rate counts completed donations out of all closed donations (completed, cancelled, expired, rejected)."
      />

      <form onSubmit={applyRange} className="card mb-6 p-4 sm:p-5" noValidate>
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="w-full sm:max-w-[200px]">
            <Input id="analytics-from" type="date" label="From date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setRangeError(''); }} />
          </div>
          <div className="w-full sm:max-w-[200px]">
            <Input id="analytics-to" type="date" label="To date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setRangeError(''); }} />
          </div>
          <div className="flex flex-wrap gap-2 md:ml-auto">
            <Button type="submit" loading={loading && !!hasRange}>Apply range</Button>
            {hasRange || from || to ? <Button variant="outline" onClick={clearRange}>Clear</Button> : null}
          </div>
        </div>
        <div className="mt-3">
          <DialogError message={rangeError} />
        </div>
        {hasRange ? (
          <p className="text-xs text-muted">
            Showing records created {applied.from ? `from ${applied.from}` : 'from the beginning'} {applied.to ? `to ${applied.to}` : 'to today'}.
          </p>
        ) : null}
      </form>

      {loading ? (
        <PageLoader label="Loading analytics…" />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : !data ? null : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Donations listed" value={listed} icon={faChartColumn} hint={hasRange ? 'Created in the selected range' : 'All non-draft donations'} />
            <StatCard label="Completed donations" value={byStatus.completed || 0} icon={faCircleCheck} tone="forest" hint="Pickup verified and distribution recorded" />
            <StatCard label="Completion rate" value={data.pickups?.completionRate ?? 0} suffix="%" icon={faArrowTrendUp} tone="mint" hint="Completed out of closed donations" />
            <StatCard label="Verified pickups" value={data.pickups?.verified ?? 0} icon={faShieldHalved} tone="white" hint="One-time codes and QR tokens used" />
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
            <ChartCard title="Monthly donation trend" subtitle="Donations listed and completed per month">
              {monthly.some((m) => m.donations > 0) ? (
                <div className="mt-4"><DonationTrendChart data={monthly} height={300} /></div>
              ) : (
                <EmptyState className="mt-4 border-0 bg-canvas" icon={faArrowTrendUp} title="No donations in this range" description="No donation records were created in the selected period." />
              )}
            </ChartCard>

            <ChartCard title="Food category distribution" subtitle="Share of donations by category">
              {categoryData.length ? (
                <>
                  <CategoryDonut data={categoryData} height={260} />
                  <ul className="mt-3 space-y-1.5 text-[13px]">
                    {(data.categories || []).slice(0, 5).map((c) => (
                      <li key={c.category} className="flex items-center justify-between gap-2">
                        <span className="text-muted">{categoryLabel(c.category)}</span>
                        <span className="num font-semibold text-ink">{c.count} · {formatQuantity(c.quantity, '')}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <EmptyState className="mt-4 border-0 bg-canvas" icon={faChartPie} title="No category data" description="Category data appears when donations exist in the selected period." />
              )}
            </ChartCard>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <ChartCard title="Donation status" subtitle="Where donations stand right now">
              {statusData.length ? (
                <div className="mt-4"><StatusBarChart data={statusData} height={Math.max(240, statusData.length * 36 + 40)} /></div>
              ) : (
                <EmptyState className="mt-4 border-0 bg-canvas" icon={faChartColumn} title="No status data" description="Status data appears when donations exist in the selected period." />
              )}
            </ChartCard>

            <ChartCard title="Organization activity" subtitle="Approved requests and completed pickups for the most active organizations">
              {topOrganizations.length ? (
                <>
                  <div className="mt-4"><GroupedBarChart data={topOrganizations} height={280} /></div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[380px] border-collapse">
                      <thead>
                        <tr className="border-b border-line">
                          <th className="table-th !px-2">Organization</th>
                          <th className="table-th !px-2">Approved</th>
                          <th className="table-th !px-2">Completed</th>
                          <th className="table-th !px-2 text-right">Quantity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {topOrganizations.map((org) => (
                          <tr key={org.name} className="transition hover:bg-soft/50">
                            <td className="table-td !px-2 !py-2.5 font-medium text-ink">{org.name}</td>
                            <td className="table-td num !px-2 !py-2.5 text-muted">{org.approved}</td>
                            <td className="table-td num !px-2 !py-2.5 font-semibold text-softemerald">{org.completed}</td>
                            <td className="table-td num !px-2 !py-2.5 text-right text-muted">{formatQuantity(org.quantity, '')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <EmptyState className="mt-4 border-0 bg-canvas" icon={faChartColumn} title="No organization activity yet" description="Organization activity appears after donors approve requests." />
              )}
            </ChartCard>
          </div>

          <section className="card mt-6 overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
              <span className="icon-tile !h-9 !w-9 !rounded-xl"><Icon icon={faLocationDot} className="h-4 w-4" /></span>
              <h2 className="font-display text-lg font-bold text-ink">Donation activity by area</h2>
            </div>
            {areaData.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse">
                  <thead>
                    <tr className="border-b border-line bg-soft/70">
                      <th className="table-th">Area</th>
                      <th className="table-th">Donations listed</th>
                      <th className="table-th">Completed</th>
                      <th className="table-th">Completion</th>
                      <th className="table-th text-right">Quantity listed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {areaData.map((area) => {
                      const rate = area.donations ? Math.round((area.completed / area.donations) * 100) : 0;
                      return (
                        <tr key={area.area} className="transition hover:bg-soft/50">
                          <td className="table-td font-medium text-ink">{area.area}</td>
                          <td className="table-td num text-ink/85">{formatNumber(area.donations)}</td>
                          <td className="table-td num font-semibold text-softemerald">{formatNumber(area.completed)}</td>
                          <td className="table-td">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-soft">
                                <div className="h-full rounded-full bg-gradient-to-r from-emerald to-fresh" style={{ width: `${rate}%` }} />
                              </div>
                              <span className="num text-xs font-semibold text-muted">{rate}%</span>
                            </div>
                          </td>
                          <td className="table-td num text-right text-ink/85">{formatQuantity(area.quantity, '')}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-5 py-10 text-center text-sm text-muted">No area data for the selected period.</div>
            )}
          </section>

          <p className="mt-4 text-center text-xs text-muted">Quantities mix different units (meals, kg, boxes, litres), so quantity totals are indicative only.</p>
        </>
      )}
    </div>
  );
}
