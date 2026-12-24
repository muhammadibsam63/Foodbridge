'use client';

import { useMemo, useState } from 'react';
import {
  faCircleCheck,
  faDownload,
  faRotateRight,
  faScaleBalanced,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useFetch } from '@/hooks/useFetch';
import { formatDateTime, formatNumber } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Stagger from '@/components/dashboard/Stagger';
import { AlertBanner } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { ErrorCard } from '../_shared';

// Data layer matches GET /api/admin/reconciliation exactly:
//   { generatedAt, readOnly, healthy,
//     scanned: { donations, requests, pickups, users, organizations },
//     summary: { total, bySeverity: { critical, high, medium, low }, byCode },
//     issues: [{ code, severity, entityType, entityId, message, related }],
//     issuesReturned }
// The detector (lib/lifecycle.js detectLifecycleInconsistencies) is
// read-only: this page reports lifecycle inconsistencies, it never repairs
// them. ?limit=1000 asks for the backend maximum so search/filter/CSV cover
// as much of the report as the API will return; summary counts always cover
// the full scan, and a truncation warning shows if issues were capped.

const SEVERITIES = ['critical', 'high', 'medium', 'low'];

const SEVERITY_META = {
  critical: { label: 'Critical', tone: 'red' },
  high: { label: 'High', tone: 'red' },
  medium: { label: 'Medium', tone: 'amber' },
  low: { label: 'Low', tone: 'slate' },
};

function normalizeIssue(raw = {}, index = 0) {
  return {
    key: `${raw.code || raw.type || 'issue'}-${raw.entityId || index}-${index}`,
    // Backend field is `code`; accept `type` too so the column stays truthful
    // if the detector ever renames it.
    type: raw.code || raw.type || 'unknown_issue',
    severity: SEVERITIES.includes(raw.severity) ? raw.severity : 'low',
    entityType: raw.entityType || 'Record',
    entityId: raw.entityId ? String(raw.entityId) : '',
    message: raw.message || '',
    related: raw.related && typeof raw.related === 'object' ? raw.related : {},
  };
}

function relatedText(related) {
  const entries = Object.entries(related || {}).filter(([, value]) => value !== null && value !== undefined);
  if (!entries.length) return '';
  return entries
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`)
    .join(' · ');
}

export default function AdminReconciliationPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/admin/reconciliation?limit=1000');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const issues = useMemo(
    () => (Array.isArray(data?.issues) ? data.issues.map(normalizeIssue) : []),
    [data]
  );
  const summary = data?.summary || {};
  const bySeverity = summary.bySeverity || {};
  const totalIssues = Number.isFinite(summary.total) ? summary.total : issues.length;
  const issuesReturned = Number.isFinite(data?.issuesReturned) ? data.issuesReturned : issues.length;
  const truncated = totalIssues > issuesReturned;
  const scanned = data?.scanned || {};
  const counts = Object.fromEntries(
    SEVERITIES.map((severity) => [
      severity,
      Number.isFinite(bySeverity[severity])
        ? bySeverity[severity]
        : issues.filter((issue) => issue.severity === severity).length,
    ])
  );

  const visible = issues.filter((issue) => {
    if (tab !== 'all' && issue.severity !== tab) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [issue.type, issue.severity, issue.entityType, issue.entityId, issue.message, relatedText(issue.related)]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  async function refresh() {
    setRefreshing(true);
    try {
      await reload({ silent: true });
      toast.success('Reconciliation refreshed');
    } finally {
      setRefreshing(false);
    }
  }

  function downloadCsv() {
    if (!visible.length) {
      toast.error('Nothing to download', 'No reconciliation issues match the current filters.');
      return;
    }
    const header = ['Severity', 'Type', 'Record type', 'Record ID', 'Message', 'Related'];
    const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const lines = visible.map((issue) =>
      [
        SEVERITY_META[issue.severity].label,
        issue.type,
        issue.entityType,
        issue.entityId,
        issue.message,
        relatedText(issue.related),
      ]
        .map(escape)
        .join(',')
    );
    const blob = new Blob([[header.map(escape).join(','), ...lines].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'foodbridge-reconciliation.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast.success('Report downloaded', `${visible.length} reconciliation issue${visible.length === 1 ? '' : 's'} saved as CSV.`);
  }

  const scannedText = [
    ['donations', scanned.donations],
    ['requests', scanned.requests],
    ['pickups', scanned.pickups],
    ['users', scanned.users],
    ['organizations', scanned.organizations],
  ]
    .filter(([, value]) => Number.isFinite(value))
    .map(([label, value]) => `${formatNumber(value)} ${label}`)
    .join(' · ');

  return (
    <div>
      <PageHeader
        eyebrow="Reconciliation"
        title="Reconciliation report"
        description="Read-only lifecycle consistency check across donations, requests and pickups. Issues are reported with severity for an admin to review — nothing is repaired automatically."
      >
        <Button variant="outline" className="min-h-11" onClick={refresh} loading={refreshing}>
          {!refreshing ? <Icon icon={faRotateRight} className="h-4 w-4" /> : null}
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </Button>
        <Button className="min-h-11" onClick={downloadCsv} disabled={loading || !issues.length}>
          <Icon icon={faDownload} className="h-4 w-4" />
          Download CSV
        </Button>
      </PageHeader>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : (
        <>
          <Stagger className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Total issues" value={totalIssues} icon={faScaleBalanced} tone={totalIssues ? 'amber' : 'forest'} hint="Across the full scan" />
            <StatCard label="Critical" value={counts.critical} icon={faTriangleExclamation} tone={counts.critical ? 'red' : 'mint'} hint="Broken links or duplicate claims" />
            <StatCard label="High" value={counts.high} icon={faTriangleExclamation} tone={counts.high ? 'red' : 'white'} hint="Quantity or ownership mismatches" />
            <StatCard label="Medium" value={counts.medium} icon={faScaleBalanced} tone={counts.medium ? 'amber' : 'white'} hint="Stale or invisible records" />
            <StatCard label="Low" value={counts.low} icon={faCircleCheck} tone="white" hint="Legacy rows needing backfill" />
          </Stagger>

          {totalIssues === 0 ? (
            <AlertBanner tone="green" icon={faCircleCheck} title="No inconsistencies found" className="mb-5">
              Donations, requests and pickups are consistent{scannedText ? ` across ${scannedText}` : ''}.
              {data?.generatedAt ? ` Checked ${formatDateTime(data.generatedAt)}.` : ''}
            </AlertBanner>
          ) : (
            <AlertBanner
              tone={counts.critical + counts.high > 0 ? 'red' : 'amber'}
              icon={faTriangleExclamation}
              title={`${formatNumber(totalIssues)} issue${totalIssues === 1 ? '' : 's'} need review`}
              className="mb-5"
            >
              {scannedText ? `Scanned ${scannedText}. ` : ''}
              {data?.generatedAt ? `Generated ${formatDateTime(data.generatedAt)}. ` : ''}
              This report is read-only — fix the underlying records, then refresh.
              {truncated
                ? ` Showing the first ${formatNumber(issuesReturned)} issues returned by the API; summary counts cover all ${formatNumber(totalIssues)}.`
                : ''}
            </AlertBanner>
          )}

          <FilterBar className="mb-5">
            <SearchBar value={search} onChange={setSearch} placeholder="Search type, record or message…" label="Search reconciliation issues" className="w-full sm:max-w-sm sm:flex-1" />
            <Tabs
              tabs={[
                { value: 'all', label: 'All', count: totalIssues },
                ...SEVERITIES.map((severity) => ({
                  value: severity,
                  label: SEVERITY_META[severity].label,
                  count: counts[severity],
                })),
              ]}
              value={tab}
              onChange={setTab}
              className="w-full sm:w-fit"
            />
            {search || tab !== 'all' ? (
              <Button variant="ghost" onClick={() => { setSearch(''); setTab('all'); }}>
                Clear filters
              </Button>
            ) : null}
          </FilterBar>

          {visible.length === 0 ? (
            <EmptyState
              icon={totalIssues === 0 ? faCircleCheck : faScaleBalanced}
              title={
                search || tab !== 'all'
                  ? 'No issues match your filters'
                  : 'Nothing to reconcile — all consistent'
              }
              description={
                search || tab !== 'all'
                  ? 'Try a different search or severity.'
                  : 'The lifecycle check found no orphaned, duplicated or mismatched records.'
              }
              action={
                search || tab !== 'all' ? (
                  <Button variant="outline" onClick={() => { setSearch(''); setTab('all'); }}>
                    Clear filters
                  </Button>
                ) : (
                  <Button href="/admin/distributions" variant="outline">
                    View distributions
                  </Button>
                )
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="w-full min-w-[980px] border-collapse">
                <thead>
                  <tr className="border-b border-line bg-soft/70">
                    <th className="table-th">Severity</th>
                    <th className="table-th">Type</th>
                    <th className="table-th">Record</th>
                    <th className="table-th">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((issue) => {
                    const meta = SEVERITY_META[issue.severity];
                    const related = relatedText(issue.related);
                    return (
                      <tr key={issue.key} className="align-top transition hover:bg-soft/50">
                        <td className="table-td">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </td>
                        <td className="table-td">
                          <code className="break-all text-[12px] font-semibold text-softemerald">{issue.type}</code>
                        </td>
                        <td className="table-td text-[13px]">
                          <p className="font-semibold text-ink">{issue.entityType}</p>
                          {issue.entityId ? (
                            <p className="mt-0.5 break-all font-mono text-[11px] text-muted">{issue.entityId}</p>
                          ) : null}
                        </td>
                        <td className="table-td text-[13px] leading-relaxed text-ink">
                          {issue.message}
                          {related ? (
                            <span className="mt-1 block break-all text-[11px] text-muted">{related}</span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
