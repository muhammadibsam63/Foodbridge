'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { faBuilding, faEye, faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { formatDate, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar, Select } from '@/components/ui/primitives';
import { ErrorCard, ORG_STATUS_TONES, OrgDetails } from '../_shared';

export default function AdminOrganizationsPage() {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const { data, loading, error, reload } = useFetch(
    `/api/admin/organizations?limit=10&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}${status ? `&status=${status}` : ''}`
  );

  useEffect(() => { setPage(1); }, [q, status]);

  const organizations = data?.organizations || [];
  const pagination = data?.pagination;
  const hasFilters = q || status;

  return (
    <div>
      <PageHeader
        eyebrow="Welfare organizations"
        title="Welfare organization management"
        description="Every registered welfare organization, its verification status, capacity and completed pickups."
      >
        <Button href="/admin/verifications" variant="outline">
          <Icon icon={faShieldHalved} className="h-4 w-4" /> Verification queue
        </Button>
      </PageHeader>

      <FilterBar className="mb-5">
        <SearchBar value={search} onChange={setSearch} placeholder="Search name, registration no., area…" label="Search organizations" className="w-full sm:max-w-sm sm:flex-1" />
        <div className="w-full sm:w-56">
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by verification status">
            <option value="">All verification statuses</option>
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Select>
        </div>
        {hasFilters ? <Button variant="ghost" onClick={() => { setSearch(''); setStatus(''); }}>Clear filters</Button> : null}
      </FilterBar>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : organizations.length === 0 ? (
        <EmptyState
          icon={faBuilding}
          title={hasFilters ? 'No organizations match your search' : 'No welfare organizations yet'}
          description={hasFilters ? 'Try a different search or verification status.' : 'Welfare organizations appear here after registration.'}
          action={hasFilters ? <Button variant="outline" onClick={() => { setSearch(''); setStatus(''); }}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="w-full min-w-[960px] border-collapse">
              <thead>
                <tr className="border-b border-line bg-soft/70">
                  <th className="table-th">Organization</th>
                  <th className="table-th">Contact</th>
                  <th className="table-th">Area</th>
                  <th className="table-th">Capacity</th>
                  <th className="table-th">Activity</th>
                  <th className="table-th">Verification</th>
                  <th className="table-th text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {organizations.map((org) => (
                  <tr key={org._id} className="align-top transition hover:bg-soft/50">
                    <td className="table-td">
                      <p className="font-semibold text-ink">{org.orgName}</p>
                      <p className="mt-0.5 text-xs text-muted">Reg. {org.regNumber}</p>
                      <p className="mt-0.5 break-all text-xs text-muted">{org.accountEmail}</p>
                    </td>
                    <td className="table-td text-[13px]">
                      <p className="font-medium text-ink">{org.contactPerson}</p>
                      <p className="mt-0.5 text-xs text-muted">{org.phone}</p>
                      {org.accountStatus === 'suspended' ? <Badge tone="red" className="mt-1.5">Account suspended</Badge> : null}
                    </td>
                    <td className="table-td text-[13px] text-ink/85">{org.area}</td>
                    <td className="table-td text-[13px]">
                      <p className="num font-semibold text-ink">{org.capacityPerDay}</p>
                      <p className="text-xs text-muted">meals/day</p>
                    </td>
                    <td className="table-td text-[13px]">
                      <p className="num font-semibold text-ink">{org.completedPickups ?? 0} completed pickups</p>
                      <p className="num text-xs text-muted">{org.activePickupCodes ?? 0} active pickup codes</p>
                    </td>
                    <td className="table-td">
                      <Badge tone={ORG_STATUS_TONES[org.verificationStatus] || 'slate'}>{org.verificationStatus}</Badge>
                      <p className="mt-1.5 text-[11px] text-muted">Submitted {formatDate(org.submittedAt || org.createdAt)}</p>
                    </td>
                    <td className="table-td text-right">
                      <Button size="sm" variant="outline" onClick={() => setDetail(org)}>
                        <Icon icon={faEye} className="h-3.5 w-3.5" /> View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} organization{pagination.total === 1 ? '' : 's'} in total</p> : null}
          </div>
        </>
      )}

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.orgName || 'Organization'}
        description={detail ? `${detail.area}, Karachi · Joined ${formatDate(detail.createdAt)}` : ''}
        size="lg"
        footer={
          detail ? (
            <>
              <span className="mr-auto text-xs text-muted">Completed pickups: <span className="num font-semibold text-ink">{detail.completedPickups ?? 0}</span></span>
              <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
              {detail.verificationStatus === 'pending' ? (
                <Button href="/admin/verifications">
                  <Icon icon={faShieldHalved} className="h-4 w-4" /> Review in verification queue
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={ORG_STATUS_TONES[detail.verificationStatus] || 'slate'}>{detail.verificationStatus}</Badge>
              {detail.accountStatus === 'suspended' ? <Badge tone="red">Account suspended</Badge> : null}
              <span className="text-xs text-muted">
                Submitted {relativeTime(detail.submittedAt || detail.createdAt)}
                {detail.reviewedAt ? ` · Reviewed ${formatDate(detail.reviewedAt)}` : ''}
              </span>
            </div>
            {detail.verificationNote ? (
              <p className="rounded-xl border border-line bg-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink/80">
                <span className="font-semibold text-ink">Verification note: </span>{detail.verificationNote}
              </p>
            ) : null}
            <OrgDetails org={detail} />
            <p className="text-xs text-muted">
              Need to change this organization&apos;s verification status? Use the{' '}
              <Link href="/admin/verifications" className="link">verification queue</Link>.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
