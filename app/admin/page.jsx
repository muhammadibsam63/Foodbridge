'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  Package,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { StatSkeleton } from '@/components/ui/Skeleton';
import { DonationTrendChart } from '@/components/charts/Charts';

const QUICK_LINKS = [
  { href: '/admin/reports', label: 'Export reports', hint: 'CSV exports for donations, organizations, requests and users', icon: FileText },
  { href: '/admin/analytics', label: 'Open analytics', hint: 'Charts with date filters built from live data', icon: BarChart3 },
  { href: '/admin/ai-insights', label: 'AI insights', hint: 'Gemini analysis of verified platform statistics', icon: Sparkles },
];

export default function AdminOverviewPage() {
  const { data, loading, error, reload } = useFetch('/api/admin/summary');

  if (loading) {
    return (
      <div>
        <PageHeader title="Overview" description="Platform performance, verification queue and recent activity." />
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
        <PageHeader title="Overview" />
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error || 'Could not load platform summary.'}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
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
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Verification queue{s.pendingVerifications > 0 ? ` (${s.pendingVerifications})` : ''}
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Registered donors" value={s.donors} icon={Users} hint="Donor accounts on the platform" href="/admin/donors" />
        <StatCard label="Welfare organizations" value={s.organizations} icon={Building2} tone="white" hint={`${s.approvedOrganizations} approved · ${s.pendingVerifications} waiting for review`} href="/admin/organizations" />
        <StatCard label="Pending verifications" value={s.pendingVerifications} icon={ShieldCheck} tone={s.pendingVerifications > 0 ? 'amber' : 'mint'} hint={s.pendingVerifications > 0 ? 'Organizations waiting for admin review' : 'No organizations waiting for review'} href="/admin/verifications" />
        <StatCard label="Active donations" value={s.activeDonations} icon={Package} tone="mint" hint={`${s.availableDonations} still open for requests`} href="/admin/donations" />
        <StatCard label="Completed donations" value={s.completedDonations} icon={CheckCircle2} tone="forest" hint={`${s.totalDonations} donations published in total`} href="/admin/donations" />
        <StatCard label="Pending requests" value={s.pendingRequests} icon={ClipboardList} tone={s.pendingRequests > 0 ? 'amber' : 'mint'} hint="Waiting for donor approval" href="/admin/requests" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <TrendingUp className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
                Monthly donation analytics
              </h2>
              <p className="mt-0.5 text-xs text-muted">Donations listed and completed, last 6 months</p>
            </div>
            <Link href="/admin/analytics" className="text-[13px] font-semibold text-emerald hover:text-forest">Open analytics</Link>
          </div>
          {hasTrend ? (
            <div className="mt-4">
              <DonationTrendChart data={monthly} height={290} />
            </div>
          ) : (
            <EmptyState className="mt-5 border-0 bg-canvas" icon={TrendingUp} title="No donations yet" description="The monthly chart fills in as donors list food on the platform." action={<Button href="/admin/donations" variant="outline">View donations</Button>} />
          )}
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <ShieldCheck className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
              Verification queue
            </h2>
            {s.pendingVerifications > 0 ? <Badge tone="amber">{s.pendingVerifications} waiting</Badge> : <Badge tone="green">All caught up</Badge>}
          </div>
          {pendingOrganizations.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-line bg-canvas px-4 py-8 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-ink">No organizations waiting</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">New welfare organization applications appear here for review.</p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {pendingOrganizations.map((org) => (
                <li key={org._id} className="rounded-xl border border-line p-3.5 transition hover:border-emerald/40 hover:bg-canvas">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{org.orgName}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{org.area}, Karachi · {org.capacityPerDay} meals/day</p>
                      <p className="mt-1 truncate text-xs text-muted">Contact: {org.contactPerson} · Submitted {relativeTime(org.submittedAt)}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {org.foodTypes.slice(0, 3).map((type) => (
                      <Badge key={type} tone="slate">{type.replaceAll('_', ' ')}</Badge>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Button href="/admin/verifications" variant="outline" className="mt-4 w-full">
            Open verification queue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </section>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink">Quick actions</h2>
          <ul className="mt-4 space-y-2.5">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link href={item.href} className="group flex items-center gap-3 rounded-xl border border-line p-3.5 transition hover:border-emerald/40 hover:bg-canvas">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink group-hover:text-forest">{item.label}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted">{item.hint}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-forest" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Activity className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
              Recent activity
            </h2>
            <Link href="/admin/activity" className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald hover:text-forest">
              Full log <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {recentActivity.length ? (
            <ul className="divide-y divide-line">
              {recentActivity.map((log) => (
                <li key={log._id} className="flex items-start gap-3 px-5 py-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald/70" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-relaxed text-ink">{log.description || log.action}</p>
                    <p className="mt-0.5 text-xs text-muted">{log.actorName} · {log.action} · {relativeTime(log.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-10 text-center text-sm text-muted">No recorded activity yet.</div>
          )}
        </section>
      </div>
    </div>
  );
}
