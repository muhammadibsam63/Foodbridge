'use client';

import { useEffect, useState } from 'react';
import {
  faBan,
  faEnvelope,
  faEnvelopeCircleCheck,
  faEye,
  faLocationDot,
  faPhone,
  faRotateLeft,
  faTriangleExclamation,
  faUser,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { formatDate, initials, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar, Select, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { DetailItem, DialogError, ErrorCard } from '../_shared';

export default function AdminDonorsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const { data, loading, error, reload } = useFetch(
    `/api/admin/users?role=donor&limit=10&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`
  );

  const [detail, setDetail] = useState(null);
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [working, setWorking] = useState(false);
  const [activateTarget, setActivateTarget] = useState(null);

  useEffect(() => { setPage(1); }, [q, statusFilter]);

  const users = data?.users || [];
  const pagination = data?.pagination;
  const hasFilters = q || statusFilter;

  async function suspendUser() {
    setDialogError('');
    if (reason.trim().length < 5) {
      setDialogError('Give a short reason for suspending this account (at least 5 characters).');
      return;
    }
    setWorking(true);
    try {
      const res = await apiFetch(`/api/admin/users/${suspendTarget._id}/suspend`, { method: 'POST', body: { action: 'suspend', reason: reason.trim() } });
      toast.success('Account suspended', res.message);
      setSuspendTarget(null);
      setDetail(null);
      setReason('');
      reload({ silent: true });
    } catch (err) {
      setDialogError(err.fields?.reason || err.message);
      toast.error('Could not suspend account', err.fields?.reason || err.message);
    } finally {
      setWorking(false);
    }
  }

  async function activateUser() {
    if (!activateTarget) return;
    setWorking(true);
    try {
      const res = await apiFetch(`/api/admin/users/${activateTarget._id}/suspend`, { method: 'POST', body: { action: 'activate' } });
      toast.success('Account reactivated', res.message);
      setActivateTarget(null);
      setDetail(null);
      reload({ silent: true });
    } catch (err) {
      toast.error('Could not reactivate account', err.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Donor management"
        title="Donor management"
        description="Review donor accounts and suspend accounts when justified. Suspended donors cannot sign in, and their open donations stop being available to organizations."
      />

      <FilterBar className="mb-5">
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name or email…" label="Search donors" className="w-full sm:max-w-sm sm:flex-1" />
        <div className="w-full sm:w-52">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by account status">
            <option value="">All account statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>
        </div>
        {hasFilters ? (
          <Button variant="ghost" onClick={() => { setSearch(''); setStatusFilter(''); }}>Clear filters</Button>
        ) : null}
      </FilterBar>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={faUsers}
          title={hasFilters ? 'No donors match your search' : 'No donors yet'}
          description={hasFilters ? 'Try a different name, email or account status.' : 'Donor accounts appear here after registration.'}
          action={hasFilters ? <Button variant="outline" onClick={() => { setSearch(''); setStatusFilter(''); }}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr className="border-b border-line bg-soft/70">
                  <th className="table-th">Donor</th>
                  <th className="table-th">Details</th>
                  <th className="table-th">Donations</th>
                  <th className="table-th">Joined</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u._id} className="align-top transition hover:bg-soft/50">
                    <td className="table-td">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint text-[13px] font-bold text-softemerald">{initials(u.name)}</span>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{u.name}</p>
                          <p className="mt-0.5 break-all text-xs text-muted">{u.email}</p>
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-muted">
                            <Icon icon={faEnvelopeCircleCheck} className={`h-3.5 w-3.5 ${u.emailVerified ? 'text-fresh' : 'text-muted/50'}`} />
                            {u.emailVerified ? 'Email verified' : 'Email not verified'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td text-[13px]">
                      {u.donorProfile ? (
                        <>
                          <p className="font-medium text-ink">{u.donorProfile.donorType || 'Donor'}</p>
                          <p className="mt-0.5 text-xs text-muted">{u.donorProfile.area || '—'}{u.donorProfile.phone ? ` · ${u.donorProfile.phone}` : ''}</p>
                        </>
                      ) : (
                        <span className="text-xs text-muted">No profile details</span>
                      )}
                    </td>
                    <td className="table-td">
                      <p className="num font-semibold text-ink">{u.stats?.donations ?? 0} listed</p>
                      <p className="num mt-0.5 text-xs text-muted">{u.stats?.completed ?? 0} completed</p>
                    </td>
                    <td className="table-td text-[13px] text-muted">
                      <p>{formatDate(u.createdAt)}</p>
                      {u.lastLoginAt ? <p className="mt-0.5 text-xs">Last login {relativeTime(u.lastLoginAt)}</p> : null}
                    </td>
                    <td className="table-td">
                      {u.status === 'suspended' ? (
                        <>
                          <Badge tone="red">Suspended</Badge>
                          {u.suspendedReason ? <p className="mt-1.5 max-w-[180px] text-[11px] leading-relaxed text-muted">{u.suspendedReason}</p> : null}
                        </>
                      ) : (
                        <Badge tone="green">Active</Badge>
                      )}
                    </td>
                    <td className="table-td text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => setDetail(u)}>
                          <Icon icon={faEye} className="h-3.5 w-3.5" /> View
                        </Button>
                        {u.status === 'suspended' ? (
                          <Button size="sm" variant="secondary" onClick={() => setActivateTarget(u)}>
                            <Icon icon={faRotateLeft} className="h-3.5 w-3.5" /> Reactivate
                          </Button>
                        ) : (
                          <Button size="sm" variant="dangerSoft" onClick={() => { setSuspendTarget(u); setReason(''); setDialogError(''); }}>
                            <Icon icon={faBan} className="h-3.5 w-3.5" /> Suspend
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} donor{pagination.total === 1 ? '' : 's'} in total</p> : null}
          </div>
        </>
      )}

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.name || 'Donor'}
        description={detail ? `Donor since ${formatDate(detail.createdAt)}${detail.lastLoginAt ? ` · Last login ${relativeTime(detail.lastLoginAt)}` : ''}` : ''}
        size="md"
        footer={
          detail ? (
            <>
              <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
              {detail.status === 'suspended' ? (
                <Button onClick={() => setActivateTarget(detail)}>
                  <Icon icon={faRotateLeft} className="h-4 w-4" /> Reactivate account
                </Button>
              ) : (
                <Button variant="dangerSoft" onClick={() => { setSuspendTarget(detail); setReason(''); setDialogError(''); }}>
                  <Icon icon={faBan} className="h-4 w-4" /> Suspend account
                </Button>
              )}
            </>
          ) : null
        }
      >
        {detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {detail.status === 'suspended' ? <Badge tone="red">Suspended</Badge> : <Badge tone="green">Active</Badge>}
              <Badge tone={detail.emailVerified ? 'mint' : 'amber'}>{detail.emailVerified ? 'Email verified' : 'Email not verified'}</Badge>
              <span className="num text-xs text-muted">{detail.stats?.donations ?? 0} listed · {detail.stats?.completed ?? 0} completed</span>
            </div>
            {detail.suspendedReason ? (
              <p className="rounded-xl border border-[#EFC4BE] bg-[#FBEAE7] px-3.5 py-3 text-[13px] leading-relaxed text-[#B23A2E]">
                <span className="font-semibold">Suspension reason: </span>{detail.suspendedReason}
              </p>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem icon={faEnvelope} label="Email"><span className="break-all">{detail.email}</span></DetailItem>
              <DetailItem icon={faUser} label="Donor type">{detail.donorProfile?.donorType || 'Not specified'}</DetailItem>
              <DetailItem icon={faLocationDot} label="Area">{detail.donorProfile?.area || 'Not specified'}</DetailItem>
              <DetailItem icon={faPhone} label="Phone">{detail.donorProfile?.phone || 'Not specified'}</DetailItem>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={!!suspendTarget}
        onClose={() => (!working ? setSuspendTarget(null) : null)}
        title="Suspend this donor account?"
        description={suspendTarget ? `${suspendTarget.name} (${suspendTarget.email}) will be signed out and cannot log in again until reactivated.` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setSuspendTarget(null)} disabled={working}>Cancel</Button>
            <Button variant="danger" onClick={suspendUser} loading={working}>
              {!working ? <Icon icon={faBan} className="h-4 w-4" /> : null}
              Suspend account
            </Button>
          </>
        }
      >
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#EFC4BE] bg-[#FBEAE7] p-3.5 text-sm text-[#B23A2E]">
          <Icon icon={faTriangleExclamation} className="mt-0.5 h-5 w-5 shrink-0" />
          <p>Suspending is recorded in the activity log and the donor is notified with your reason.</p>
        </div>
        <DialogError message={dialogError} />
        <Textarea
          id="suspend-reason"
          label="Reason for suspension *"
          rows={3}
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Repeatedly listed unsafe or misleading food details after a warning."
          hint="The donor sees this reason in their notification."
        />
      </Modal>

      <ConfirmDialog
        open={!!activateTarget}
        onClose={() => setActivateTarget(null)}
        onConfirm={activateUser}
        title="Reactivate this donor account?"
        description={activateTarget ? `${activateTarget.name} will be able to sign in again.` : ''}
        confirmLabel="Reactivate account"
        loading={working}
      />
    </div>
  );
}
