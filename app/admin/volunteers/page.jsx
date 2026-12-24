'use client';

import { useMemo, useState } from 'react';
import {
  faBan,
  faCircleCheck,
  faEnvelope,
  faLocationDot,
  faPeopleCarryBox,
  faPhone,
  faRotateLeft,
  faTruckFast,
  faUserCheck,
  faUserClock,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { formatDate, initials } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Stagger from '@/components/dashboard/Stagger';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { DialogError, ErrorCard } from '../_shared';
import { VolunteerBadge, asArray, normalizeVolunteer } from '@/components/volunteer/ops';

const ACTIONS = {
  approve: { status: 'approved', label: 'Approve', title: 'Approve volunteer', verb: 'approved', icon: faUserCheck, variant: 'primary' },
  reject: { status: 'rejected', label: 'Reject', title: 'Reject volunteer', verb: 'rejected', icon: faXmark, variant: 'danger' },
  suspend: { status: 'suspended', label: 'Suspend', title: 'Suspend volunteer', verb: 'suspended', icon: faBan, variant: 'dangerSoft' },
  reactivate: { status: 'approved', label: 'Reactivate', title: 'Reactivate volunteer', verb: 'reactivated', icon: faRotateLeft, variant: 'primary' },
};

function actionsFor(status) {
  if (status === 'pending') return ['approve', 'reject'];
  if (['approved', 'active'].includes(status)) return ['suspend'];
  if (status === 'suspended' || status === 'rejected') return ['reactivate'];
  return ['approve', 'reject'];
}

export default function AdminVolunteersPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/admin/volunteers?limit=100');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [target, setTarget] = useState(null); // { volunteer, action }
  const [reason, setReason] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [working, setWorking] = useState(false);

  const volunteers = useMemo(
    () => asArray(data, ['volunteers', 'users', 'items']).map(normalizeVolunteer),
    [data]
  );
  const counts = {
    all: volunteers.length,
    pending: volunteers.filter((v) => v.status === 'pending').length,
    approved: volunteers.filter((v) => ['approved', 'active'].includes(v.status)).length,
    suspended: volunteers.filter((v) => v.status === 'suspended').length,
    rejected: volunteers.filter((v) => v.status === 'rejected').length,
  };
  const visible = volunteers.filter((volunteer) => {
    if (tab === 'approved' && !['approved', 'active'].includes(volunteer.status)) return false;
    if (tab !== 'all' && tab !== 'approved' && volunteer.status !== tab) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [volunteer.name, volunteer.email, volunteer.phone, volunteer.area, volunteer.vehicleType]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  function openAction(volunteer, action) {
    setTarget({ volunteer, action });
    setReason('');
    setDialogError('');
  }

  async function confirmAction() {
    if (!target || working) return;
    const meta = ACTIONS[target.action];
    setWorking(true);
    setDialogError('');
    try {
      // Contract: PATCH /api/admin/volunteers { id, action, note? } where
      // action is approve|reject|suspend — the UI's "reactivate" is an
      // approve on the backend, and the dialog reason is sent as `note`.
      const res = await apiFetch('/api/admin/volunteers', {
        method: 'PATCH',
        body: {
          id: target.volunteer.id,
          action: target.action === 'reactivate' ? 'approve' : target.action,
          note: reason.trim() || undefined,
        },
      });
      toast.success(`Volunteer ${meta.verb}`, res.message || `${target.volunteer.name} was ${meta.verb}.`);
      setTarget(null);
      reload({ silent: true });
    } catch (err) {
      const message = err.fields ? Object.values(err.fields)[0] : err.message;
      setDialogError(message);
      toast.error(`Could not ${target.action} volunteer`, message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Volunteer management"
        title="Volunteer management"
        description="Approve volunteers before welfare organizations can assign them pickup and delivery tasks. Suspend a volunteer to stop new assignments."
      />

      <Stagger className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending approval" value={counts.pending} icon={faUserClock} tone={counts.pending ? 'amber' : 'mint'} hint="Waiting for an admin decision" />
        <StatCard label="Approved volunteers" value={counts.approved} icon={faUserCheck} tone="forest" hint="Can receive task assignments" />
        <StatCard label="Suspended" value={counts.suspended} icon={faBan} tone={counts.suspended ? 'red' : 'white'} hint="Cannot receive new tasks" />
        <StatCard label="Total volunteers" value={counts.all} icon={faPeopleCarryBox} tone="white" hint="All volunteer accounts" />
      </Stagger>

      <FilterBar className="mb-5">
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name, email, area…" label="Search volunteers" className="w-full sm:max-w-sm sm:flex-1" />
        <Tabs
          tabs={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'pending', label: 'Pending', count: counts.pending },
            { value: 'approved', label: 'Approved', count: counts.approved },
            { value: 'suspended', label: 'Suspended', count: counts.suspended },
            { value: 'rejected', label: 'Rejected', count: counts.rejected },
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
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={faPeopleCarryBox}
          title={search || tab !== 'all' ? 'No volunteers match your filters' : 'No volunteers yet'}
          description={
            search || tab !== 'all'
              ? 'Try a different search or status.'
              : 'Volunteer accounts appear here after registration, ready for approval.'
          }
          action={
            search || tab !== 'all' ? (
              <Button variant="outline" onClick={() => { setSearch(''); setTab('all'); }}>
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[920px] border-collapse">
            <thead>
              <tr className="border-b border-line bg-soft/70">
                <th className="table-th">Volunteer</th>
                <th className="table-th">Area &amp; transport</th>
                <th className="table-th">Tasks</th>
                <th className="table-th">Joined</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((volunteer) => (
                <tr key={volunteer.id} className="align-top transition hover:bg-soft/50">
                  <td className="table-td">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint text-[13px] font-bold text-softemerald">
                        {initials(volunteer.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{volunteer.name}</p>
                        <p className="mt-0.5 flex items-center gap-1 break-all text-xs text-muted">
                          <Icon icon={faEnvelope} className="h-3 w-3 shrink-0 text-emerald" />
                          {volunteer.email || '—'}
                        </p>
                        {volunteer.phone ? (
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                            <Icon icon={faPhone} className="h-3 w-3 shrink-0 text-emerald" />
                            {volunteer.phone}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="table-td text-[13px]">
                    <p className="flex items-center gap-1.5 font-medium text-ink">
                      <Icon icon={faLocationDot} className="h-3.5 w-3.5 text-emerald" />
                      {volunteer.area || 'Area not set'}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      <Icon icon={faTruckFast} className="h-3.5 w-3.5 text-emerald" />
                      {volunteer.vehicleType || 'Transport not set'}
                      {volunteer.availability ? ` · ${volunteer.availability}` : ''}
                    </p>
                  </td>
                  <td className="table-td text-[13px]">
                    <p className="num font-semibold text-ink">{volunteer.tasksCompleted} completed</p>
                    <p className="num mt-0.5 text-xs text-muted">{volunteer.activeTasks} active</p>
                  </td>
                  <td className="table-td text-[13px] text-muted">{volunteer.joinedAt ? formatDate(volunteer.joinedAt) : '—'}</td>
                  <td className="table-td">
                    <VolunteerBadge status={volunteer.status} />
                  </td>
                  <td className="table-td">
                    <div className="flex flex-wrap justify-end gap-2">
                      {actionsFor(volunteer.status).map((action) => {
                        const meta = ACTIONS[action];
                        return (
                          <Button
                            key={action}
                            size="sm"
                            variant={meta.variant}
                            className="min-h-10"
                            onClick={() => openAction(volunteer, action)}
                          >
                            <Icon icon={meta.icon} className="h-3.5 w-3.5" />
                            {meta.label}
                          </Button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={!!target}
        onClose={() => (!working ? setTarget(null) : null)}
        title={target ? ACTIONS[target.action].title : ''}
        description={
          target
            ? target.action === 'approve' || target.action === 'reactivate'
              ? `${target.volunteer.name} will be able to receive pickup and delivery tasks from welfare organizations.`
              : target.action === 'reject'
                ? `${target.volunteer.name} will not be approved as a volunteer and cannot receive tasks.`
                : `${target.volunteer.name} will stop receiving new tasks until reactivated.`
            : ''
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" className="min-h-11" onClick={() => setTarget(null)} disabled={working}>
              Cancel
            </Button>
            <Button
              variant={target ? ACTIONS[target.action].variant : 'primary'}
              className="min-h-11"
              onClick={confirmAction}
              loading={working}
              disabled={working}
              aria-busy={working}
            >
              {!working && target ? <Icon icon={ACTIONS[target.action].icon} className="h-4 w-4" /> : null}
              {working ? 'Updating…' : target ? ACTIONS[target.action].label : ''}
            </Button>
          </>
        }
      >
        <div>
          <DialogError message={dialogError} />
          {target && ['reject', 'suspend'].includes(target.action) ? (
            <Textarea
              id="volunteer-action-reason"
              label="Reason (optional)"
              rows={3}
              maxLength={300}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={working}
              className="resize-none"
              placeholder="Short reason recorded with this decision."
            />
          ) : (
            <p className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-mint/50 px-4 py-3.5 text-sm leading-relaxed text-softemerald">
              <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0" />
              The volunteer is notified about this decision.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
