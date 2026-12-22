'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, MailCheck, RotateCcw, Search, ShieldOff, UserX, Users } from 'lucide-react';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { formatDate, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

export default function AdminDonorsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const { data, loading, error, reload } = useFetch(
    `/api/admin/users?role=donor&limit=10&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`
  );

  const [suspendTarget, setSuspendTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [working, setWorking] = useState(false);
  const [activateTarget, setActivateTarget] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [q, statusFilter]);

  const users = data?.users || [];
  const pagination = data?.pagination;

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
      setReason('');
      reload({ silent: true });
    } catch (err) {
      setDialogError(err.fields?.reason || err.message);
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

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="field-input pl-9"
            aria-label="Search donors"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="field-input sm:w-44" aria-label="Filter by account status">
          <option value="">All account statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title={q || statusFilter ? 'No donors match your search' : 'No donors yet'}
          description={q || statusFilter ? 'Try a different name, email or account status.' : 'Donor accounts appear here after registration.'}
          action={q || statusFilter ? <Button variant="outline" onClick={() => { setSearch(''); setStatusFilter(''); }}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/70 text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">Donor</th>
                    <th className="px-4 py-3 font-semibold">Details</th>
                    <th className="px-4 py-3 font-semibold">Donations</th>
                    <th className="px-4 py-3 font-semibold">Joined</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {users.map((u) => (
                    <tr key={u._id} className="align-top transition hover:bg-canvas/50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">{u.name}</p>
                        <p className="mt-0.5 break-all text-xs text-muted">{u.email}</p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted">
                          <MailCheck className={`h-3.5 w-3.5 ${u.emailVerified ? 'text-emerald' : 'text-muted/60'}`} aria-hidden="true" />
                          {u.emailVerified ? 'Email verified' : 'Email not verified'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-ink/85">
                        {u.donorProfile ? (
                          <>
                            <p className="font-medium">{u.donorProfile.donorType || 'Donor'}</p>
                            <p className="mt-0.5 text-xs text-muted">{u.donorProfile.area || '—'}{u.donorProfile.phone ? ` · ${u.donorProfile.phone}` : ''}</p>
                          </>
                        ) : (
                          <span className="text-xs text-muted">No profile details</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="num font-semibold text-ink">{u.stats?.donations ?? 0} listed</p>
                        <p className="num mt-0.5 text-xs text-muted">{u.stats?.completed ?? 0} completed</p>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-muted">
                        <p>{formatDate(u.createdAt)}</p>
                        {u.lastLoginAt ? <p className="mt-0.5 text-xs">Last login {relativeTime(u.lastLoginAt)}</p> : null}
                      </td>
                      <td className="px-4 py-3.5">
                        {u.status === 'suspended' ? (
                          <>
                            <Badge tone="red">Suspended</Badge>
                            {u.suspendedReason ? <p className="mt-1.5 max-w-[180px] text-[11px] leading-relaxed text-muted">{u.suspendedReason}</p> : null}
                          </>
                        ) : (
                          <Badge tone="green">Active</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {u.status === 'suspended' ? (
                          <Button size="sm" variant="outline" onClick={() => setActivateTarget(u)}>
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reactivate
                          </Button>
                        ) : (
                          <Button size="sm" variant="dangerSoft" onClick={() => { setSuspendTarget(u); setReason(''); setDialogError(''); }}>
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" /> Suspend
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} donor{pagination.total === 1 ? '' : 's'} in total</p> : null}
          </div>
        </>
      )}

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
              {!working ? <ShieldOff className="h-4 w-4" aria-hidden="true" /> : null}
              Suspend account
            </Button>
          </>
        }
      >
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] p-3.5 text-sm text-[#8f2626]">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>Suspending is recorded in the activity log and the donor is notified with your reason.</p>
        </div>
        {dialogError ? <p className="mb-3 rounded-lg bg-[#FDECEC] px-3 py-2 text-sm text-[#B42E2E]" role="alert">{dialogError}</p> : null}
        <label htmlFor="suspend-reason" className="field-label">Reason for suspension *</label>
        <textarea
          id="suspend-reason"
          rows={3}
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="field-input resize-none"
          placeholder="e.g. Repeatedly listed unsafe or misleading food details after a warning."
        />
        <p className="field-hint">The donor sees this reason in their notification.</p>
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
