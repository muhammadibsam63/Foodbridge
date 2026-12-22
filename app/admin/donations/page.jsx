'use client';

import { useEffect, useState } from 'react';
import {
  faBan,
  faBoxOpen,
  faEye,
  faLocationDot,
  faShieldHalved,
  faTriangleExclamation,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { AREA_NAMES, CATEGORIES, DONATION_STATUSES, STATUS_META, categoryImage, categoryLabel, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar, Select, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { DetailItem, DialogError, ErrorCard } from '../_shared';

const CAN_REJECT = ['draft', 'available', 'requested'];
const CAN_CANCEL = ['available', 'requested', 'accepted', 'ready_for_pickup'];

function allowedActions(status) {
  const actions = [];
  if (CAN_REJECT.includes(status)) actions.push('reject');
  if (CAN_CANCEL.includes(status)) actions.push('cancel');
  return actions;
}

export default function AdminDonationsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
  const [page, setPage] = useState(1);

  // Topbar global search lands here as ?q=…
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('q');
    if (initial) setSearch(initial);
  }, []);

  const params = new URLSearchParams({ limit: '10', page: String(page) });
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (category) params.set('category', category);
  if (area) params.set('area', area);
  const { data, loading, error, reload } = useFetch(`/api/admin/donations?${params.toString()}`);

  useEffect(() => { setPage(1); }, [q, status, category, area]);

  const donations = data?.donations || [];
  const pagination = data?.pagination;
  const statusCounts = data?.statusCounts || {};
  const totalAll = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);
  const tabs = [
    { value: '', label: 'All', count: totalAll },
    ...DONATION_STATUSES.filter((s) => statusCounts[s] > 0).map((s) => ({ value: s, label: STATUS_META[s]?.label || s, count: statusCounts[s] })),
  ];

  const [detail, setDetail] = useState(null);
  const [moderate, setModerate] = useState(null); // { donation, action }
  const [note, setNote] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [working, setWorking] = useState(false);

  function openModerate(donation, action) {
    setModerate({ donation, action });
    setNote('');
    setDialogError('');
    setDetail(null);
  }

  async function submitModeration() {
    if (!moderate) return;
    setDialogError('');
    if (note.trim().length < 5) {
      setDialogError('Add a short moderation note (at least 5 characters). The donor and affected organizations receive it.');
      return;
    }
    setWorking(true);
    try {
      const res = await apiFetch(`/api/admin/donations/${moderate.donation._id}/moderate`, {
        method: 'POST',
        body: { action: moderate.action, note: note.trim() },
      });
      toast.success(moderate.action === 'reject' ? 'Listing rejected' : 'Donation cancelled', res.message);
      setModerate(null);
      reload({ silent: true });
    } catch (err) {
      setDialogError(err.fields?.note || err.message);
      toast.error('Moderation failed', err.fields?.note || err.message);
    } finally {
      setWorking(false);
    }
  }

  const hasFilters = q || status || category || area;
  const clearFilters = () => { setSearch(''); setStatus(''); setCategory(''); setArea(''); };

  return (
    <div>
      <PageHeader
        eyebrow="Donation management"
        title="Donation management"
        description="Review every donation listing, including drafts. Remove misleading or unsafe listings and cancel problematic donations. Open requests are closed and everyone affected is notified."
      />

      <Tabs tabs={tabs} value={status} onChange={setStatus} className="mb-4 w-full sm:w-fit" />

      <FilterBar className="mb-5">
        <SearchBar value={search} onChange={setSearch} placeholder="Search title, area, description…" label="Search donations" className="w-full sm:max-w-xs sm:flex-1" />
        <div className="w-full sm:w-48">
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>
        <div className="w-full sm:w-48">
          <Select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Filter by area">
            <option value="">All areas</option>
            {AREA_NAMES.map((name) => <option key={name} value={name}>{name}</option>)}
          </Select>
        </div>
        {hasFilters ? <Button variant="ghost" onClick={clearFilters}>Clear filters</Button> : null}
      </FilterBar>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : donations.length === 0 ? (
        <EmptyState
          icon={faBoxOpen}
          title={hasFilters ? 'No donations match your filters' : 'No donations yet'}
          description={hasFilters ? 'Try another status, category, area or search term.' : 'Donations from donors appear here as soon as they are created, including drafts.'}
          action={hasFilters ? <Button variant="outline" onClick={clearFilters}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="w-full min-w-[1020px] border-collapse">
              <thead>
                <tr className="border-b border-line bg-soft/70">
                  <th className="table-th">Donation</th>
                  <th className="table-th">Donor</th>
                  <th className="table-th">Quantity</th>
                  <th className="table-th">Area</th>
                  <th className="table-th">Pickup window</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {donations.map((d) => {
                  const actions = allowedActions(d.status);
                  return (
                    <tr key={d._id} className="align-top transition hover:bg-soft/50">
                      <td className="table-td">
                        <div className="flex items-start gap-3">
                          <span className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-emerald-50 sm:block">
                            <FoodImage src={d.imageUrl || categoryImage(d.category)} alt={d.title} sizes="44px" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-ink">{d.title}</p>
                            <p className="mt-0.5 text-xs text-muted">{categoryLabel(d.category)} · listed {relativeTime(d.createdAt)}</p>
                            {d.requestsCount > 0 ? (
                              <p className="mt-0.5 text-xs text-muted">{d.requestsCount} request{d.requestsCount === 1 ? '' : 's'} · accepted by {d.acceptedOrganizationName || '—'}</p>
                            ) : null}
                            {d.moderationNote ? (
                              <p className="mt-1.5 max-w-[260px] rounded-md bg-soft px-2 py-1 text-[11px] leading-relaxed text-muted">Admin note: {d.moderationNote}</p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="table-td text-[13px]">
                        <p className="font-medium text-ink">{d.donorName}</p>
                        <p className="mt-0.5 break-all text-xs text-muted">{d.donorEmail}</p>
                      </td>
                      <td className="table-td num text-[13px] font-medium text-ink">{formatQuantity(d.quantity, unitLabel(d.quantityUnit))}</td>
                      <td className="table-td text-[13px] text-ink/85">{d.pickupArea}</td>
                      <td className="table-td text-[13px] text-ink/85">
                        <p>{formatShortDateTime(d.pickupWindowEnd)}</p>
                        <p className="text-xs text-muted">closes</p>
                      </td>
                      <td className="table-td">
                        <StatusBadge status={d.status} />
                        {d.status === 'draft' && !d.safetyAcknowledged ? <p className="mt-1 text-[11px] text-muted">Not safety-confirmed</p> : null}
                      </td>
                      <td className="table-td text-right">
                        <div className="inline-flex flex-col items-stretch gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => setDetail(d)}>
                            <Icon icon={faEye} className="h-3.5 w-3.5" /> View
                          </Button>
                          {actions.includes('reject') ? (
                            <Button size="sm" variant="dangerSoft" onClick={() => openModerate(d, 'reject')}>
                              <Icon icon={faShieldHalved} className="h-3.5 w-3.5" /> Reject listing
                            </Button>
                          ) : null}
                          {actions.includes('cancel') ? (
                            <Button size="sm" variant="outline" onClick={() => openModerate(d, 'cancel')}>
                              <Icon icon={faBan} className="h-3.5 w-3.5" /> Cancel donation
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} donation{pagination.total === 1 ? '' : 's'} match</p> : null}
          </div>
        </>
      )}

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.title || 'Donation'}
        description={detail ? `${categoryLabel(detail.category)} · Listed ${relativeTime(detail.createdAt)}` : ''}
        size="lg"
        footer={
          detail ? (
            <>
              <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
              {allowedActions(detail.status).includes('reject') ? (
                <Button variant="dangerSoft" onClick={() => openModerate(detail, 'reject')}>
                  <Icon icon={faShieldHalved} className="h-4 w-4" /> Reject listing
                </Button>
              ) : null}
              {allowedActions(detail.status).includes('cancel') ? (
                <Button variant="outline" onClick={() => openModerate(detail, 'cancel')}>
                  <Icon icon={faBan} className="h-4 w-4" /> Cancel donation
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <div className="space-y-5">
            <div className="relative h-44 overflow-hidden rounded-2xl bg-emerald-50">
              <FoodImage src={detail.imageUrl || categoryImage(detail.category)} alt={detail.title} sizes="(max-width: 768px) 100vw, 640px" />
              <span className="absolute left-3 top-3"><StatusBadge status={detail.status} /></span>
            </div>
            {detail.description ? <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{detail.description}</p> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem icon={faUser} label="Donor">
                {detail.donorName}
                <span className="block break-all text-xs text-muted">{detail.donorEmail}</span>
              </DetailItem>
              <DetailItem icon={faBoxOpen} label="Quantity">{formatQuantity(detail.quantity, unitLabel(detail.quantityUnit))}</DetailItem>
              <DetailItem icon={faLocationDot} label="Pickup area">
                {detail.pickupArea}
                {detail.pickupAddress ? <span className="block text-xs text-muted">{detail.pickupAddress}</span> : null}
              </DetailItem>
              <DetailItem icon={faShieldHalved} label="Safety confirmation">
                {detail.safetyAcknowledged ? 'Confirmed by donor' : 'Not safety-confirmed'}
              </DetailItem>
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-muted">
              <span className="chip">Pickup window closes {formatShortDateTime(detail.pickupWindowEnd)}</span>
              {detail.requestsCount > 0 ? <span className="chip">{detail.requestsCount} request{detail.requestsCount === 1 ? '' : 's'}</span> : null}
              {detail.acceptedOrganizationName ? <span className="chip">Accepted by {detail.acceptedOrganizationName}</span> : null}
            </div>
            {detail.moderationNote ? (
              <p className="rounded-xl border border-line bg-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink/80">
                <span className="font-semibold text-ink">Admin note: </span>{detail.moderationNote}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={!!moderate}
        onClose={() => (!working ? setModerate(null) : null)}
        title={moderate ? `${moderate.action === 'reject' ? 'Reject' : 'Cancel'} "${moderate.donation.title}"?` : ''}
        description={
          moderate?.action === 'reject'
            ? 'Rejecting hides the listing. Pending and approved requests are closed, active pickup codes stop working, and the donor can no longer publish it.'
            : 'Cancelling stops the donation. Pending and approved requests are cancelled, active pickup codes stop working, and the donation is closed.'
        }
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setModerate(null)} disabled={working}>Keep as is</Button>
            <Button variant="danger" onClick={submitModeration} loading={working}>
              {!working ? <Icon icon={faShieldHalved} className="h-4 w-4" /> : null}
              {moderate?.action === 'reject' ? 'Reject listing' : 'Cancel donation'}
            </Button>
          </>
        }
      >
        {moderate ? (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-soft/60 px-3.5 py-3 text-[13px]">
            <span className="font-semibold text-ink">{moderate.donation.donorName}</span>
            <span className="text-muted">·</span>
            <span className="num text-muted">{formatQuantity(moderate.donation.quantity, unitLabel(moderate.donation.quantityUnit))}</span>
            <span className="text-muted">·</span>
            <StatusBadge status={moderate.donation.status} />
            {moderate.donation.requestsCount > 0 ? (
              <Badge tone="amber">{moderate.donation.requestsCount} request{moderate.donation.requestsCount === 1 ? '' : 's'} will be closed</Badge>
            ) : null}
          </div>
        ) : null}
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] p-3.5 text-sm text-[#8f2626]">
          <Icon icon={faTriangleExclamation} className="mt-0.5 h-5 w-5 shrink-0" />
          <p>This action is recorded in the activity log. The donor and every organization with an open request are notified with your note.</p>
        </div>
        <DialogError message={dialogError} />
        <Textarea
          id="moderate-note"
          label="Moderation note *"
          rows={3}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={moderate?.action === 'reject' ? 'e.g. Listing does not match food safety rules. Please review the timing guidance before listing again.' : 'e.g. Donor reported the food was no longer available.'}
          hint="At least 5 characters. Everyone affected receives this note."
        />
      </Modal>
    </div>
  );
}
