'use client';

import { useMemo, useState } from 'react';
import {
  faBoxesStacked,
  faBuilding,
  faCircleCheck,
  faClipboardCheck,
  faScaleBalanced,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useFetch } from '@/hooks/useFetch';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Stagger from '@/components/dashboard/Stagger';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar } from '@/components/ui/primitives';
import { ErrorCard } from '../_shared';
import { DistributionCard, asArray, normalizeDistribution } from '@/components/volunteer/ops';

export default function AdminDistributionsPage() {
  const { data, loading, error, reload } = useFetch('/api/admin/distributions?limit=100');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');

  const records = useMemo(
    () => asArray(data, ['distributions', 'records', 'items']).map(normalizeDistribution),
    [data]
  );
  const partial = records.filter((r) => r.isPartial);
  const full = records.filter((r) => !r.isPartial);
  const beneficiaries = records.reduce((sum, r) => sum + (Number.isFinite(r.beneficiaries) ? r.beneficiaries : 0), 0);
  const organizations = new Set(records.map((r) => r.orgName).filter(Boolean)).size;

  const visible = (tab === 'partial' ? partial : tab === 'full' ? full : records).filter((record) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [record.title, record.orgName, record.location, record.method, record.recordedBy]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div>
      <PageHeader
        eyebrow="Distributions"
        title="Distributions"
        description="Every full and partial distribution recorded by welfare organizations, with quantity, remaining food and beneficiaries."
      >
        <Button href="/admin/reconciliation" variant="outline" className="min-h-11">
          <Icon icon={faScaleBalanced} className="h-4 w-4" />
          Reconciliation report
        </Button>
      </PageHeader>

      <Stagger className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Distribution records" value={records.length} icon={faBoxesStacked} tone="forest" hint="Full and partial distributions" />
        <StatCard label="Partial distributions" value={partial.length} icon={faClipboardCheck} tone={partial.length ? 'amber' : 'mint'} hint="Food still remaining to distribute" />
        <StatCard label="Beneficiaries served" value={beneficiaries} icon={faUsers} tone="white" hint="Across all recorded distributions" />
        <StatCard label="Organizations" value={organizations} icon={faBuilding} tone="mint" hint="Organizations that recorded distributions" />
      </Stagger>

      <FilterBar className="mb-5">
        <SearchBar value={search} onChange={setSearch} placeholder="Search food, organization, location…" label="Search distributions" className="w-full sm:max-w-sm sm:flex-1" />
        <Tabs
          tabs={[
            { value: 'all', label: 'All', count: records.length },
            { value: 'partial', label: 'Partial', count: partial.length },
            { value: 'full', label: 'Fully distributed', count: full.length },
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

      {loading ? (
        <TableSkeleton rows={4} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={faBoxesStacked}
          title={search || tab !== 'all' ? 'No distributions match your filters' : 'No distributions recorded yet'}
          description={
            search || tab !== 'all'
              ? 'Try a different search or filter.'
              : 'When welfare organizations record distributions, they appear here with quantity and beneficiaries.'
          }
          action={
            search || tab !== 'all' ? (
              <Button variant="outline" onClick={() => { setSearch(''); setTab('all'); }}>
                Clear filters
              </Button>
            ) : (
              <Button href="/admin/reconciliation" variant="outline">
                <Icon icon={faCircleCheck} className="h-4 w-4" />
                Open reconciliation
              </Button>
            )
          }
        />
      ) : (
        <Stagger depKey={`${tab}-${search}`} className="space-y-4">
          {visible.map((record) => (
            <DistributionCard key={record.id} record={record} showOrg />
          ))}
        </Stagger>
      )}
    </div>
  );
}
