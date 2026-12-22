'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Package, Search, ShieldAlert } from 'lucide-react';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { AREA_NAMES, CATEGORIES, DONATION_STATUSES, STATUS_META, categoryLabel, unitLabel } from '@/lib/constants';
import { formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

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

  const params = new URLSearchParams({ limit: '10', page: String(page) });
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (category) params.set('category', category);
  if (area) params.set('area', area);
  const { data, loading, error, reload } = useFetch(`/api/admin/donations?${params.toString()}`);

  useEffect(() => {
    setPage(1);
  }, [q, status, category, area]);

  const donations = data?.donations || [];
  const pagination = data?.pagination;
  const statusCounts = data?.statusCounts || {};
  const totalAll = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);
  const tabs = [
    { value: '', label: 'All', count: totalAll },
    ...DONATION_STATUSES.filter((s) => statusCounts[s] > 0).map((s) => ({ value: s, label: STATUS_META[s]?.label || s, count: statusCounts[s] })),
  ];

  const [moderate, setModerate] = useState(null); // { donation, action }
  const [note, setNote] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [working, setWorking] = useState(false);

  function openModerate(donation, action) {
    setModerate({ donation, action });
    setNote('');
    setDialogError('');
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
    } finally {
      setWorking(false);
    }
  }

  const hasFilters = q || status || category || area;

  return (
    <div>
      <PageHeader
        eyebrow="Donation management"
        title="Donation management"
        description="Review every donation listing, including drafts. Remove misleading or unsafe listings and cancel problematic donations. Open requests are closed and everyone affected is notified."
      />

      <Tabs tabs={tabs} value={status} onChange={setStatus} className="mb-4 w-full sm:w-fit" />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, area, description…" className="field-input pl-9" aria-label="Search donations" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="field-input" aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <select value={area} onChange={(e) => setArea(e.target.value)} className="field-input" aria-label="Filter by area">
          <option value="">All areas</option>
          {AREA_NAMES.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
        {hasFilters ? (
          <Button variant="outline" onClick={() => { setSearch(''); setStatus(''); setCategory(''); setArea(''); }}>Clear filters</Button>
        ) : null}
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : donations.length === 0 ? (
        <EmptyState
          icon={Package}
          title={hasFilters ? 'No donations match your filters' : 'No donations yet'}
          description={hasFilters ? 'Try another status, category, area or search term.' : 'Donations from donors appear here as soon as they are created, including drafts.'}
          action={hasFilters ? <Button variant="outline" onClick={() => { setSearch(''); setStatus(''); setCategory(''); setArea(''); }}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/70 text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">Donation</th>
                    <th className="px-4 py-3 font-semibold">Donor</th>
                    <th className="px-4 py-3 font-semibold">Quantity</th>
                    <th className="px-4 py-3 font-semibold">Area</th>
                    <th className="px-4 py-3 font-semibold">Pickup window</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {donations.map((d) => {
                    const actions = allowedActions(d.status);
                    return (
                      <tr key={d._id} className="align-top transition hover:bg-canvas/50">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-ink">{d.title}</p>
                          <p className="mt-0.5 text-xs text-muted">{categoryLabel(d.category)} · listed {relativeTime(d.createdAt)}</p>
                          {d.requestsCount > 0 ? <p className="mt-0.5 text-xs text-muted">{d.requestsCount} request{d.requestsCount === 1 ? '' : 's'} · accepted by {d.acceptedOrganizationName || '—'}</p> : null}
                          {d.moderationNote ? <p className="mt-1.5 max-w-[240px] rounded-md bg-canvas px-2 py-1 text-[11px] leading-relaxed text-muted">Admin note: {d.moderationNote}</p> : null}
                        </td>
                        <td className="px-4 py-3.5 text-[13px]">
                          <p className="font-medium text-ink">{d.donorName}</p>
                          <p className="mt-0.5 break-all text-xs text-muted">{d.donorEmail}</p>
                        </td>
                        <td className="px-4 py-3.5 text-[13px] font-medium text-ink">{formatQuantity(d.quantity, unitLabel(d.quantityUnit))}</td>
                        <td className="px-4 py-3.5 text-[13px] text-ink/85">{d.pickupArea}</td>
                        <td className="px-4 py-3.5 text-[13px] text-ink/85">
                          <p>{formatShortDateTime(d.pickupWindowEnd)}</p>
                          <p className="text-xs text-muted">closes</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={d.status} />
                          {d.status === 'draft' && !d.safetyAcknowledged ? <p className="mt-1 text-[11px] text-muted">Not safety-confirmed</p> : null}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {actions.length ? (
                            <div className="inline-flex flex-col items-stretch gap-1.5">
                              {actions.includes('reject') ? (
                                <Button size="sm" variant="dangerSoft" onClick={() => openModerate(d, 'reject')}>
                                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Reject listing
                                </Button>
                              ) : null}
                              {actions.includes('cancel') ? (
                                <Button size="sm" variant="outline" onClick={() => openModerate(d, 'cancel')}>Cancel donation</Button>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-xs text-muted">No actions</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} donation{pagination.total === 1 ? '' : 's'} match</p> : null}
          </div>
        </>
      )}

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
              {!working ? <ShieldAlert className="h-4 w-4" aria-hidden="true" /> : null}
              {moderate?.action === 'reject' ? 'Reject listing' : 'Cancel donation'}
            </Button>
          </>
        }
      >
        {moderate ? (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-canvas px-3.5 py-3 text-[13px]">
            <span className="font-semibold text-ink">{moderate.donation.donorName}</span>
            <span className="text-muted">·</span>
            <span className="text-muted">{formatQuantity(moderate.donation.quantity, unitLabel(moderate.donation.quantityUnit))}</span>
            <span className="text-muted">·</span>
            <StatusBadge status={moderate.donation.status} />
            {moderate.donation.requestsCount > 0 ? <Badge tone="amber">{moderate.donation.requestsCount} request{moderate.donation.requestsCount === 1 ? '' : 's'} will be closed</Badge> : null}
          </div>
        ) : null}
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] p-3.5 text-sm text-[#8f2626]">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>This action is recorded in the activity log. The donor and every organization with an open request are notified with your note.</p>
        </div>
        {dialogError ? <p className="mb-3 rounded-lg bg-[#FDECEC] px-3 py-2 text-sm text-[#B42E2E]" role="alert">{dialogError}</p> : null}
        <label htmlFor="moderate-note" className="field-label">Moderation note *</label>
        <textarea
          id="moderate-note"
          rows={3}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="field-input resize-none"
          placeholder={moderate?.action === 'reject' ? 'e.g. Listing does not match food safety rules. Please review the timing guidance before listing again.' : 'e.g. Donor reported the food was no longer available.'}
        />
        <p className="field-hint">At least 5 characters. Everyone affected receives this note.</p>
      </Modal>
    </div>
  );
}
