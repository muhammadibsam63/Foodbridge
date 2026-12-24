'use client';

import Link from 'next/link';
import {
  faArrowRight,
  faArrowTrendUp,
  faBoxOpen,
  faBuilding,
  faChartColumn,
  faCircleCheck,
  faClipboardList,
  faClockRotateLeft,
  faFileCsv,
  faShieldHalved,
  faUsers,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useFetch } from '@/hooks/useFetch';
import { categoryLabel, unitLabel } from '@/lib/constants';
import { formatQuantity, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import GamificationPanel from '@/components/dashboard/GamificationPanel';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { StatSkeleton } from '@/components/ui/Skeleton';
import { DonationTrendChart } from '@/components/charts/Charts';
import { ErrorCard } from './_shared';

const QUICK_LINKS = [
  { href: '/admin/reports', label: 'Export reports', hint: 'CSV exports for donations, organizations, requests and users', icon: faFileCsv },
  { href: '/admin/analytics', label: 'Open analytics', hint: 'Charts with date filters built from live data', icon: faChartColumn },
  { href: '/admin/ai-insights', label: 'AI insights', hint: 'AI analysis of verified platform statistics', icon: faWandMagicSparkles },
  { href: '/admin/pickups', label: 'Pickup & QR status', hint: 'Active codes, verified handovers and expired pickups', icon: faClipboardList },
];

function SectionCard({ title, icon, action, children }) {
  return (
    <section className="card min-w-0 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink">
          <span className="icon-tile !h-9 !w-9 !rounded-xl"><Icon icon={icon} className="h-4 w-4" /></span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function RecentList({ fetchState, items, emptyText, renderItem }) {
  if (fetchState.loading) {
    return <div className="mt-4 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-12 w-full" />)}</div>;
  }
  if (fetchState.error) return <p className="mt-4 rounded-xl bg-[#FBEAE7] px-3.5 py-3 text-sm text-[#B23A2E]">{fetchState.error}</p>;
  if (!items.length) {
    return <p className="mt-4 rounded-2xl border border-dashed border-line bg-soft/50 px-4 py-8 text-center text-sm text-muted">{emptyText}</p>;
  }
  return <ul className="mt-3 divide-y divide-line">{items.map(renderItem)}</ul>;
}

export default function AdminOverviewPage() {
  const { data, loading, error, reload } = useFetch('/api/admin/summary');
  const donationsFetch = useFetch('/api/admin/donations?limit=5&page=1');
  const requestsFetch = useFetch('/api/requests?limit=5&page=1');

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Admin command center" title="Platform overview" description="Platform performance, verification queue and recent activity." />
        <StatSkeleton count={6} />
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="card h-[340px] p-6"><div className="skeleton h-full w-full" /></div>
          <div className="card h-[340px] p-6"><div className="skeleton h-full w-full" /></div>
        </div>
      </div>
    );
  }

  if (error || !data?.stats) {
    return (
      <div>
        <PageHeader eyebrow="Admin command center" title="Platform overview" />
        <ErrorCard message={error || 'Could not load platform summary.'} onRetry={() => reload()} />
      </div>
    );
  }

  const s = data.stats;
  const monthly = data.monthly || [];
  const pendingOrganizations = data.pendingOrganizations || [];
  const recentActivity = data.recentActivity || [];
  const hasTrend = monthly.some((m) => m.donations > 0);

  return (
    <div>
      <PageHeader
        eyebrow="Admin command center"
        title="Platform overview"
        description="Live numbers from the FoodBridge database. Every action you take in the admin portal is recorded in the activity log."
      >
        <Button href="/admin/verifications" variant={s.pendingVerifications > 0 ? 'primary' : 'outline'}>
          <Icon icon={faShieldHalved} className="h-4 w-4" />
          Verification queue{s.pendingVerifications > 0 ? ` (${s.pendingVerifications})` : ''}
        </Button>
        <Button href="/admin/reports" variant="outline">
          <Icon icon={faFileCsv} className="h-4 w-4" /> Export CSV
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Registered donors" value={s.donors} icon={faUsers} hint="Donor accounts on the platform" href="/admin/donors" />
        <StatCard label="Welfare organizations" value={s.organizations} icon={faBuilding} tone="white" hint={`${s.approvedOrganizations} approved · ${s.pendingVerifications} waiting for review`} href="/admin/organizations" />
        <StatCard label="Pending verifications" value={s.pendingVerifications} icon={faShieldHalved} tone={s.pendingVerifications > 0 ? 'amber' : 'mint'} hint={s.pendingVerifications > 0 ? 'Organizations waiting for admin review' : 'No organizations waiting for review'} href="/admin/verifications" />
        <StatCard label="Active donations" value={s.activeDonations} icon={faBoxOpen} tone="mint" hint={`${s.availableDonations} still open for requests`} href="/admin/donations" />
        <StatCard label="Completed donations" value={s.completedDonations} icon={faCircleCheck} tone="forest" hint={`${s.totalDonations} donations published in total`} href="/admin/donations" />
        <StatCard label="Pending requests" value={s.pendingRequests} icon={faClipboardList} tone={s.pendingRequests > 0 ? 'amber' : 'mint'} hint="Waiting for donor approval" href="/admin/requests" />
      </div>

      <GamificationPanel data={data} title="Platform recognition" className="mt-6" showCertificate={false} />

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <SectionCard title="Monthly donation analytics" icon={faArrowTrendUp} action={<Link href="/admin/analytics" className="text-[13px] font-semibold text-emerald transition hover:text-softemerald">Open analytics</Link>}>
          <p className="mt-1 text-xs text-muted">Donations listed and completed, last 6 months</p>
          {hasTrend ? (
            <div className="mt-4"><DonationTrendChart data={monthly} height={290} /></div>
          ) : (
            <EmptyState className="mt-5 border-0 bg-canvas" icon={faArrowTrendUp} title="No donations yet" description="The monthly chart fills in as donors list food on the platform." action={<Button href="/admin/donations" variant="outline">View donations</Button>} />
          )}
        </SectionCard>

        <SectionCard title="Verification queue" icon={faShieldHalved} action={s.pendingVerifications > 0 ? <Badge tone="amber">{s.pendingVerifications} waiting</Badge> : <Badge tone="green">All caught up</Badge>}>
          {pendingOrganizations.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-line bg-soft/60 px-4 py-8 text-center">
              <Icon icon={faCircleCheck} className="mx-auto h-7 w-7 text-fresh" />
              <p className="mt-2 text-sm font-semibold text-ink">No organizations waiting</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">New welfare organization applications appear here for review.</p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {pendingOrganizations.map((org) => (
                <li key={org._id} className="rounded-2xl border border-line p-3.5 transition hover:border-emerald/40 hover:bg-soft/50">
                  <p className="truncate text-sm font-bold text-ink">{org.orgName}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">{org.area}, Karachi · {org.capacityPerDay} meals/day</p>
                  <p className="mt-1 truncate text-xs text-muted">Contact: {org.contactPerson} · Submitted {relativeTime(org.submittedAt)}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {(org.foodTypes || []).slice(0, 3).map((type) => <Badge key={type} tone="slate">{categoryLabel(type)}</Badge>)}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Button href="/admin/verifications" variant="outline" className="mt-4 w-full">
            Open verification queue <Icon icon={faArrowRight} className="h-4 w-4" />
          </Button>
        </SectionCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SectionCard title="Recent donations" icon={faBoxOpen} action={<Link href="/admin/donations" className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald transition hover:text-softemerald">All donations <Icon icon={faArrowRight} className="h-3.5 w-3.5" /></Link>}>
          <RecentList
            fetchState={donationsFetch}
            items={donationsFetch.data?.donations || []}
            emptyText="No donations listed yet."
            renderItem={(d) => (
              <li key={d._id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{d.title}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">{d.donorName} · {formatQuantity(d.quantity, unitLabel(d.quantityUnit))} · {d.pickupArea} · {relativeTime(d.createdAt)}</p>
                </div>
                <StatusBadge status={d.status} className="shrink-0" />
              </li>
            )}
          />
        </SectionCard>

        <SectionCard title="Recent requests" icon={faClipboardList} action={<Link href="/admin/requests" className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald transition hover:text-softemerald">All requests <Icon icon={faArrowRight} className="h-3.5 w-3.5" /></Link>}>
          <RecentList
            fetchState={requestsFetch}
            items={requestsFetch.data?.requests || []}
            emptyText="No donation requests yet."
            renderItem={(r) => (
              <li key={r._id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{r.donation?.title || 'Donation'}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">{r.organization?.orgName || 'Unknown organization'} · {formatQuantity(r.requestedQuantity, unitLabel(r.donation?.quantityUnit || ''))} · {relativeTime(r.createdAt)}</p>
                </div>
                <StatusBadge status={r.status} className="shrink-0" />
              </li>
            )}
          />
        </SectionCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionCard title="Quick actions" icon={faArrowRight}>
          <ul className="mt-4 space-y-2.5">
            {QUICK_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="group flex items-center gap-3 rounded-2xl border border-line p-3.5 transition hover:-translate-y-0.5 hover:border-emerald/40 hover:bg-soft/50 hover:shadow-lift">
                  <span className="icon-tile !h-10 !w-10"><Icon icon={item.icon} className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink group-hover:text-softemerald">{item.label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">{item.hint}</span>
                  </span>
                  <Icon icon={faArrowRight} className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-softemerald" />
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-4">
            <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink">
              <span className="icon-tile !h-9 !w-9 !rounded-xl"><Icon icon={faClockRotateLeft} className="h-4 w-4" /></span>
              Recent activity
            </h2>
            <Link href="/admin/activity" className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald transition hover:text-softemerald">
              Full log <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentActivity.length ? (
            <ol className="px-5 py-2">
              {recentActivity.map((log, index) => (
                <li key={log._id} className="relative flex items-start gap-3.5 py-3">
                  {index < recentActivity.length - 1 ? <span className="absolute left-[5px] top-8 h-[calc(100%-16px)] w-px bg-line" aria-hidden="true" /> : null}
                  <span className="relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-charcoal bg-fresh shadow-soft ring-1 ring-emerald-100" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-relaxed text-ink">{log.description || log.action}</p>
                    <p className="mt-0.5 text-xs text-muted">{log.actorName} · {log.action} · {relativeTime(log.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="px-5 py-10 text-center text-sm text-muted">No recorded activity yet.</div>
          )}
        </section>
      </div>
    </div>
  );
}
