'use client';

import { useState } from 'react';
import { AlertCircle, BarChart3, CheckCircle2, MapPin, PieChart, ShieldCheck, TrendingUp } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { STATUS_META, categoryLabel, unitLabel } from '@/lib/constants';
import { formatNumber, formatQuantity } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { PageLoader } from '@/components/ui/Skeleton';
import { CategoryDonut, DonationTrendChart, GroupedBarChart, StatusBarChart } from '@/components/charts/Charts';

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
          <div className="flex-1 sm:max-w-[190px]">
            <label htmlFor="analytics-from" className="field-label">From date</label>
            <input id="analytics-from" type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setRangeError(''); }} className="field-input" />
          </div>
          <div className="flex-1 sm:max-w-[190px]">
            <label htmlFor="analytics-to" className="field-label">To date</label>
            <input id="analytics-to" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setRangeError(''); }} className="field-input" />
          </div>
          <div className="flex flex-wrap gap-2 md:ml-auto">
            <Button type="submit">Apply range</Button>
            {hasRange || from || to ? <Button variant="outline" onClick={clearRange}>Clear</Button> : null}
          </div>
        </div>
        {rangeError ? (
          <p className="mt-3 flex items-start gap-2 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {rangeError}
          </p>
        ) : null}
        {hasRange ? (
          <p className="mt-3 text-xs text-muted">
            Showing records created {applied.from ? `from ${applied.from}` : 'from the beginning'} {applied.to ? `to ${applied.to}` : 'to today'}.
          </p>
        ) : null}
      </form>

      {loading ? (
        <PageLoader label="Loading analytics…" />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : !data ? null : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Donations listed" value={listed} icon={BarChart3} hint={hasRange ? 'Created in the selected range' : 'All non-draft donations'} />
            <StatCard label="Completed donations" value={byStatus.completed || 0} icon={CheckCircle2} tone="forest" hint="Pickup verified and distribution recorded" />
            <StatCard label="Completion rate" value={data.pickups?.completionRate ?? 0} suffix="%" icon={TrendingUp} tone="mint" hint="Completed out of closed donations" />
            <StatCard label="Verified pickups" value={data.pickups?.verified ?? 0} icon={ShieldCheck} tone="white" hint="One-time codes and QR tokens used" />
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
            <section className="card p-6">
              <h2 className="font-display text-lg font-bold text-ink">Monthly donation trend</h2>
              <p className="mt-0.5 text-xs text-muted">Donations listed and completed per month</p>
              {monthly.some((m) => m.donations > 0) ? (
                <div className="mt-4"><DonationTrendChart data={monthly} height={300} /></div>
              ) : (
                <EmptyState className="mt-4 border-0 bg-canvas" icon={TrendingUp} title="No donations in this range" description="No donation records were created in the selected period." />
              )}
            </section>

            <section className="card p-6">
              <h2 className="font-display text-lg font-bold text-ink">Food category distribution</h2>
              <p className="mt-0.5 text-xs text-muted">Share of donations by category</p>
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
                <EmptyState className="mt-4 border-0 bg-canvas" icon={PieChart} title="No category data" description="Category data appears when donations exist in the selected period." />
              )}
            </section>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <section className="card p-6">
              <h2 className="font-display text-lg font-bold text-ink">Donation status</h2>
              <p className="mt-0.5 text-xs text-muted">Where donations stand right now</p>
              {statusData.length ? (
                <div className="mt-4"><StatusBarChart data={statusData} height={Math.max(240, statusData.length * 36 + 40)} /></div>
              ) : (
                <EmptyState className="mt-4 border-0 bg-canvas" icon={BarChart3} title="No status data" description="Status data appears when donations exist in the selected period." />
              )}
            </section>

            <section className="card p-6">
              <h2 className="font-display text-lg font-bold text-ink">Organization activity</h2>
              <p className="mt-0.5 text-xs text-muted">Approved requests and completed pickups for the most active organizations</p>
              {topOrganizations.length ? (
                <>
                  <div className="mt-4">
                    <GroupedBarChart data={topOrganizations} height={280} />
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[380px] text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                          <th className="py-2 pr-3 font-semibold">Organization</th>
                          <th className="py-2 pr-3 font-semibold">Approved</th>
                          <th className="py-2 pr-3 font-semibold">Completed</th>
                          <th className="py-2 text-right font-semibold">Quantity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {topOrganizations.map((org) => (
                          <tr key={org.name}>
                            <td className="py-2 pr-3 font-medium text-ink">{org.name}</td>
                            <td className="num py-2 pr-3 text-muted">{org.approved}</td>
                            <td className="num py-2 pr-3 font-semibold text-forest">{org.completed}</td>
                            <td className="num py-2 text-right text-muted">{formatQuantity(org.quantity, '')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <EmptyState className="mt-4 border-0 bg-canvas" icon={BarChart3} title="No organization activity yet" description="Organization activity appears after donors approve requests." />
              )}
            </section>
          </div>

          <section className="card mt-6 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-5 py-4">
              <MapPin className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-ink">Donation activity by area</h2>
            </div>
            {areaData.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas/70 text-xs uppercase tracking-wide text-muted">
                      <th className="px-5 py-3 font-semibold">Area</th>
                      <th className="px-4 py-3 font-semibold">Donations listed</th>
                      <th className="px-4 py-3 font-semibold">Completed</th>
                      <th className="px-4 py-3 font-semibold">Completion</th>
                      <th className="px-5 py-3 text-right font-semibold">Quantity listed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {areaData.map((area) => {
                      const rate = area.donations ? Math.round((area.completed / area.donations) * 100) : 0;
                      return (
                        <tr key={area.area} className="transition hover:bg-canvas/50">
                          <td className="px-5 py-3 font-medium text-ink">{area.area}</td>
                          <td className="num px-4 py-3 text-ink/85">{formatNumber(area.donations)}</td>
                          <td className="num px-4 py-3 font-semibold text-forest">{formatNumber(area.completed)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-canvas">
                                <div className="h-full rounded-full bg-emerald" style={{ width: `${rate}%` }} />
                              </div>
                              <span className="num text-xs font-semibold text-muted">{rate}%</span>
                            </div>
                          </td>
                          <td className="num px-5 py-3 text-right text-ink/85">{formatQuantity(area.quantity, '')}</td>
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
