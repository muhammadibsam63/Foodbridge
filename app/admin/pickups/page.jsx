'use client';

import { useMemo, useState } from 'react';
import {
  faBoxOpen,
  faBuilding,
  faCircleCheck,
  faClock,
  faEye,
  faKey,
  faPhone,
  faQrcode,
  faTruckFast,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useFetch } from '@/hooks/useFetch';
import { unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar } from '@/components/ui/primitives';
import { DetailItem, ErrorCard } from '../_shared';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'awaiting_ready', label: 'Awaiting ready' },
  { value: 'active', label: 'Active codes' },
  { value: 'used', label: 'Verified' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
];

function MethodBadge({ item }) {
  if (item.status === 'awaiting_ready') return <Badge tone="amber">Code not generated yet</Badge>;
  if (item.method === 'qr') {
    return (
      <Badge tone="mint">
        <Icon icon={faQrcode} className="h-3 w-3" /> QR token
      </Badge>
    );
  }
  if (item.method) {
    return (
      <Badge tone="slate">
        <Icon icon={faKey} className="h-3 w-3" /> 6-digit code
      </Badge>
    );
  }
  return <Badge tone="slate">Code / QR</Badge>;
}

export default function AdminPickupsPage() {
  const { data, loading, error, reload } = useFetch('/api/pickups');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);

  const all = useMemo(() => data?.pickups || [], [data]);
  const counts = useMemo(
    () =>
      all.reduce((acc, item) => {
        acc[item.status] = (acc[item.status] || 0) + 1;
        return acc;
      }, {}),
    [all]
  );
  const filtered = useMemo(() => {
    const byStatus = filter === 'all' ? all : all.filter((item) => item.status === filter);
    const term = search.trim().toLowerCase();
    if (!term) return byStatus;
    return byStatus.filter((item) =>
      [item.donation?.title, item.organization?.orgName, item.request?.pickupContactName, item.donation?.pickupArea]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [all, filter, search]);

  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const items = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const verifiedCount = counts.used || 0;
  const activeCount = counts.active || 0;

  return (
    <div>
      <PageHeader
        eyebrow="Pickup management"
        title="Pickup management & QR verification"
        description="Monitor pickup verification across the platform: donations waiting to be marked ready, active one-time codes and QR tokens, verified handovers and codes that expired or were revoked. Codes themselves are never shown to admins."
      >
        <span className="chip"><Icon icon={faQrcode} className="h-3.5 w-3.5 text-emerald" /> {activeCount} active code{activeCount === 1 ? '' : 's'}</span>
        <span className="chip"><Icon icon={faCircleCheck} className="h-3.5 w-3.5 text-emerald" /> {verifiedCount} verified</span>
      </PageHeader>

      <Tabs
        tabs={FILTERS.map((f) => ({ ...f, count: f.value === 'all' ? all.length : counts[f.value] || 0 }))}
        value={filter}
        onChange={(value) => { setFilter(value); setPage(1); }}
        className="mb-4 w-full sm:w-fit"
      />

      <FilterBar className="mb-5">
        <SearchBar
          value={search}
          onChange={(value) => { setSearch(value); setPage(1); }}
          placeholder="Search donation, organization, contact, area…"
          label="Search pickups"
          className="w-full sm:max-w-sm sm:flex-1"
        />
        {search ? <Button variant="ghost" onClick={() => setSearch('')}>Clear search</Button> : null}
      </FilterBar>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={faTruckFast}
          title={search ? 'No pickups match your search' : filter === 'all' ? 'No pickups yet' : `No pickups with status "${filter.replaceAll('_', ' ')}"`}
          description="Pickups appear when a donor accepts a request. The one-time code and QR token are created when the donor marks the donation ready for pickup, and the organization verifies the handover by scanning the QR or entering the code."
          action={
            search || filter !== 'all' ? (
              <Button variant="outline" onClick={() => { setSearch(''); setFilter('all'); }}>Show all pickups</Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="w-full min-w-[1080px] border-collapse">
              <thead>
                <tr className="border-b border-line bg-soft/70">
                  <th className="table-th">Donation</th>
                  <th className="table-th">Organization</th>
                  <th className="table-th">Pickup contact</th>
                  <th className="table-th">Verification</th>
                  <th className="table-th">Code issued</th>
                  <th className="table-th">Expires</th>
                  <th className="table-th">Verified</th>
                  <th className="table-th text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => (
                  <tr key={`${item.kind}-${item.requestId}`} className="align-top transition hover:bg-soft/50">
                    <td className="table-td">
                      <p className="font-semibold text-ink">{item.donation?.title || 'Donation'}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {item.donation ? `${formatQuantity(item.donation.quantity, unitLabel(item.donation.quantityUnit))} · ${item.donation.pickupArea}` : ''}
                      </p>
                      {item.donation?.status ? <div className="mt-1.5"><StatusBadge status={item.donation.status} /></div> : null}
                    </td>
                    <td className="table-td text-[13px]">
                      <p className="font-medium text-ink">{item.organization?.orgName || '—'}</p>
                      <p className="mt-0.5 text-xs text-muted">{item.organization?.area || 'Karachi'}</p>
                    </td>
                    <td className="table-td text-[13px]">
                      <p className="font-medium text-ink">{item.request?.pickupContactName || '—'}</p>
                      <p className="mt-0.5 text-xs text-muted">{item.request?.pickupContactPhone || '—'}{item.request?.vehicleType ? ` · ${item.request.vehicleType}` : ''}</p>
                    </td>
                    <td className="table-td">
                      <div className="flex flex-col items-start gap-1.5">
                        <StatusBadge status={item.status} />
                        <MethodBadge item={item} />
                      </div>
                    </td>
                    <td className="table-td text-[13px] text-ink/85">{item.issuedAt ? formatShortDateTime(item.issuedAt) : <span className="text-xs text-muted">Not generated yet</span>}</td>
                    <td className="table-td text-[13px] text-ink/85">{item.expiresAt ? formatShortDateTime(item.expiresAt) : <span className="text-xs text-muted">—</span>}</td>
                    <td className="table-td text-[13px] text-ink/85">
                      {item.usedAt ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-softemerald">
                          <Icon icon={faCircleCheck} className="h-4 w-4 text-fresh" /> {formatDateTime(item.usedAt)}
                        </span>
                      ) : (
                        <span className="text-xs text-muted">Not yet</span>
                      )}
                    </td>
                    <td className="table-td text-right">
                      <Button size="sm" variant="outline" onClick={() => setDetail(item)}>
                        <Icon icon={faEye} className="h-3.5 w-3.5" /> View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
            <p className="text-xs text-muted">
              {filtered.length} pickup{filtered.length === 1 ? '' : 's'}
              {filter === 'all' ? '' : ` with status "${filter.replaceAll('_', ' ')}"`}
              {search ? ' match your search' : ''}
            </p>
          </div>
        </>
      )}

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.donation?.title || 'Pickup'}
        description={detail ? `${detail.organization?.orgName || 'Organization'} · ${detail.donation?.pickupArea || 'Karachi'}` : ''}
        size="lg"
        footer={<Button variant="outline" onClick={() => setDetail(null)}>Close</Button>}
      >
        {detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} />
              <MethodBadge item={detail} />
              {detail.donation?.status ? <StatusBadge status={detail.donation.status} /> : null}
            </div>

            <div className="rounded-2xl border border-line bg-soft/60 p-4 text-[13px] leading-relaxed text-ink/85">
              <p className="flex items-start gap-2.5">
                <Icon icon={faQrcode} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                <span>
                  {detail.status === 'awaiting_ready'
                    ? 'The donor has not marked this donation ready yet, so no pickup code or QR token exists.'
                    : detail.status === 'used'
                      ? `This handover was verified${detail.method === 'qr' ? ' by scanning the QR token' : detail.method ? ' with the 6-digit code' : ''}${detail.usedAt ? ` on ${formatDateTime(detail.usedAt)}` : ''}.`
                      : detail.status === 'active'
                        ? 'A one-time code and QR token are active for this pickup. The organization verifies the handover by scanning the QR or entering the code. Admins never see the code itself.'
                        : `This pickup code is ${detail.status.replaceAll('_', ' ')} and can no longer be used to verify a handover.`}
                </span>
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem icon={faBoxOpen} label="Donation">
                {detail.donation?.title || 'Donation'}
                <span className="block text-xs text-muted">
                  {detail.donation ? `${formatQuantity(detail.donation.quantity, unitLabel(detail.donation.quantityUnit))} · ${detail.donation.pickupArea}` : ''}
                </span>
              </DetailItem>
              <DetailItem icon={faBuilding} label="Organization">
                {detail.organization?.orgName || '—'}
                <span className="block text-xs text-muted">{detail.organization?.area || 'Karachi'}</span>
              </DetailItem>
              <DetailItem icon={faUser} label="Pickup contact">{detail.request?.pickupContactName || '—'}</DetailItem>
              <DetailItem icon={faPhone} label="Contact phone">
                {detail.request?.pickupContactPhone || '—'}
                {detail.request?.vehicleType ? <span className="block text-xs text-muted">{detail.request.vehicleType}</span> : null}
              </DetailItem>
              <DetailItem icon={faClock} label="Code issued">{detail.issuedAt ? formatDateTime(detail.issuedAt) : 'Not generated yet'}</DetailItem>
              <DetailItem icon={faClock} label="Expires">{detail.expiresAt ? formatDateTime(detail.expiresAt) : '—'}</DetailItem>
              <DetailItem icon={faCircleCheck} label="Verified">{detail.usedAt ? formatDateTime(detail.usedAt) : 'Not yet'}</DetailItem>
              <DetailItem icon={faTruckFast} label="Pickup status">{detail.status.replaceAll('_', ' ')}</DetailItem>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
