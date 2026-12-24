'use client';

import { useEffect, useState } from 'react';
import { faBoxOpen, faBuilding, faClipboardList, faEye, faLocationDot, faPhone, faTruckFast, faUser } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar } from '@/components/ui/primitives';
import { DetailItem, ErrorCard } from '../_shared';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
];

function Timeline({ request }) {
  const steps = [
    { label: 'Request sent', at: request.createdAt, done: true },
    { label: 'Donor answered', at: request.respondedAt, done: !!request.respondedAt },
    { label: 'Picked up', at: request.pickedUpAt, done: !!request.pickedUpAt },
    { label: 'Completed', at: request.completedAt, done: !!request.completedAt },
  ];
  return (
    <ol>
      {steps.map((step, index) => (
        <li key={step.label} className="relative flex items-start gap-3 pb-4 last:pb-0">
          {index < steps.length - 1 ? <span className="absolute left-[5px] top-4 h-[calc(100%-12px)] w-px bg-line" aria-hidden="true" /> : null}
          <span className={`relative mt-1 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-charcoal shadow-soft ring-1 ${step.done ? 'bg-fresh ring-emerald-100' : 'bg-line ring-line'}`} aria-hidden="true" />
          <div className="min-w-0">
            <p className={`text-[13px] font-semibold ${step.done ? 'text-ink' : 'text-muted'}`}>{step.label}</p>
            <p className="text-xs text-muted">{step.at ? `${formatShortDateTime(step.at)} (${relativeTime(step.at)})` : 'Not yet'}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function AdminRequestsPage() {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const { data, loading, error, reload } = useFetch(
    `/api/requests?limit=15&page=${page}${status ? `&status=${status}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`
  );

  useEffect(() => { setPage(1); }, [q, status]);

  const requests = data?.requests || [];
  const pagination = data?.pagination;
  const hasFilters = status || q;

  return (
    <div>
      <PageHeader
        eyebrow="Request management"
        title="Request management"
        description="Monitor every donation request between welfare organizations and donors. Requests are read-only for admins; use Donation Management to stop a problematic listing."
      >
        <Button href="/admin/donations" variant="outline">
          <Icon icon={faBoxOpen} className="h-4 w-4" /> Donation management
        </Button>
      </PageHeader>

      <Tabs tabs={STATUS_TABS} value={status} onChange={setStatus} className="mb-4 w-full sm:w-fit" />

      <FilterBar className="mb-5">
        <SearchBar value={search} onChange={setSearch} placeholder="Search organization or pickup contact…" label="Search requests" className="w-full sm:max-w-sm sm:flex-1" />
        {hasFilters ? <Button variant="ghost" onClick={() => { setSearch(''); setStatus(''); }}>Clear filters</Button> : null}
      </FilterBar>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={faClipboardList}
          title={hasFilters ? 'No requests match your filters' : 'No donation requests yet'}
          description={hasFilters ? 'Try another status or search term.' : 'When a welfare organization requests a donation, it appears here with its full history.'}
          action={hasFilters ? <Button variant="outline" onClick={() => { setSearch(''); setStatus(''); }}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="w-full min-w-[1080px] border-collapse">
              <thead>
                <tr className="border-b border-line bg-soft/70">
                  <th className="table-th">Donation</th>
                  <th className="table-th">Organization</th>
                  <th className="table-th">Requested</th>
                  <th className="table-th">Pickup contact</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Timeline</th>
                  <th className="table-th text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {requests.map((r) => (
                  <tr key={r._id} className="align-top transition hover:bg-soft/50">
                    <td className="table-td">
                      <div className="flex items-start gap-3">
                        <span className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-emerald-50 sm:block">
                          <FoodImage src={r.donation?.imageUrl || categoryImage(r.donation?.category)} alt={r.donation?.title || 'Donation'} sizes="44px" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{r.donation?.title || 'Donation'}</p>
                          <p className="mt-0.5 text-xs text-muted">{r.donation?.pickupArea || 'Karachi'} · listed {formatQuantity(r.donation?.quantity || 0, unitLabel(r.donation?.quantityUnit || ''))}</p>
                          {r.donation?.pickupAddress ? <p className="mt-1 max-w-[240px] text-[11px] leading-relaxed text-muted">{r.donation.pickupAddress}</p> : null}
                        </div>
                      </div>
                    </td>
                    <td className="table-td text-[13px]">
                      <p className="font-medium text-ink">{r.organization?.orgName || 'Unknown organization'}</p>
                      <p className="mt-0.5 text-xs text-muted">{r.organization?.area || 'Karachi'}</p>
                    </td>
                    <td className="table-td num text-[13px] font-medium text-ink">{formatQuantity(r.requestedQuantity, unitLabel(r.donation?.quantityUnit || ''))}</td>
                    <td className="table-td text-[13px]">
                      <p className="font-medium text-ink">{r.pickupContactName}</p>
                      <p className="mt-0.5 text-xs text-muted">{r.pickupContactPhone}{r.vehicleType ? ` · ${r.vehicleType}` : ''}</p>
                    </td>
                    <td className="table-td">
                      <div className="flex flex-col items-start gap-1.5">
                        <StatusBadge status={r.status} />
                        {r.donation?.status ? <StatusBadge status={r.donation.status} /> : null}
                      </div>
                      {r.donorResponseNote ? <p className="mt-1.5 max-w-[200px] rounded-md bg-soft px-2 py-1 text-[11px] leading-relaxed text-muted">{r.donorResponseNote}</p> : null}
                    </td>
                    <td className="table-td text-xs text-muted">
                      <p>Sent {relativeTime(r.createdAt)}</p>
                      {r.respondedAt ? <p className="mt-0.5">Answered {formatShortDateTime(r.respondedAt)}</p> : null}
                      {r.pickedUpAt ? <p className="mt-0.5">Picked up {formatShortDateTime(r.pickedUpAt)}</p> : null}
                      {r.completedAt ? <p className="mt-0.5 font-medium text-softemerald">Completed {formatShortDateTime(r.completedAt)}</p> : null}
                    </td>
                    <td className="table-td text-right">
                      <Button size="sm" variant="outline" onClick={() => setDetail(r)}>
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
            {pagination ? <p className="text-xs text-muted">{pagination.total} request{pagination.total === 1 ? '' : 's'} match</p> : null}
          </div>
        </>
      )}

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.donation?.title || 'Request'}
        description={detail ? `${detail.organization?.orgName || 'Unknown organization'} · Sent ${relativeTime(detail.createdAt)}` : ''}
        size="lg"
        footer={<Button variant="outline" onClick={() => setDetail(null)}>Close</Button>}
      >
        {detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} />
              {detail.donation?.status ? <StatusBadge status={detail.donation.status} /> : null}
              <span className="num text-xs text-muted">
                Requested {formatQuantity(detail.requestedQuantity, unitLabel(detail.donation?.quantityUnit || ''))} of {formatQuantity(detail.donation?.quantity || 0, unitLabel(detail.donation?.quantityUnit || ''))} listed
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem icon={faBuilding} label="Organization">
                {detail.organization?.orgName || 'Unknown organization'}
                <span className="block text-xs text-muted">{detail.organization?.area || 'Karachi'}</span>
              </DetailItem>
              <DetailItem icon={faLocationDot} label="Pickup location">
                {detail.donation?.pickupArea || 'Karachi'}
                {detail.donation?.pickupAddress ? <span className="block text-xs text-muted">{detail.donation.pickupAddress}</span> : null}
              </DetailItem>
              <DetailItem icon={faUser} label="Pickup contact">{detail.pickupContactName}</DetailItem>
              <DetailItem icon={faPhone} label="Contact phone">{detail.pickupContactPhone}</DetailItem>
              <DetailItem icon={faTruckFast} label="Vehicle">{detail.vehicleType || 'Not specified'}</DetailItem>
              <DetailItem icon={faBoxOpen} label="Donation">{detail.donation?.title || 'Donation'}</DetailItem>
            </div>
            {detail.collectionNotes ? (
              <div>
                <h3 className="text-sm font-bold text-ink">Collection notes from organization</h3>
                <p className="mt-1.5 whitespace-pre-line rounded-xl border border-line bg-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink/85">{detail.collectionNotes}</p>
              </div>
            ) : null}
            {detail.distributionNotes || detail.distributedCount != null ? (
              <div>
                <h3 className="text-sm font-bold text-ink">Distribution</h3>
                <p className="mt-1.5 whitespace-pre-line rounded-xl border border-line bg-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink/85">
                  {detail.distributedCount != null ? <span className="num font-semibold text-ink">{detail.distributedCount} people served. </span> : null}
                  {detail.distributionNotes}
                </p>
              </div>
            ) : null}
            {detail.donorResponseNote ? (
              <div>
                <h3 className="text-sm font-bold text-ink">Donor response note</h3>
                <p className="mt-1.5 whitespace-pre-line rounded-xl border border-line bg-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink/85">{detail.donorResponseNote}</p>
              </div>
            ) : null}
            <div>
              <h3 className="mb-3 text-sm font-bold text-ink">Timeline</h3>
              <Timeline request={detail} />
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
