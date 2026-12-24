'use client';

// Shared volunteer / distribution UI helpers.
// The ops APIs are built by a parallel worker, so every reader below is
// defensive about response shape: flat records, nested
// { assignment, donation, request, organization } records, and the common
// list envelopes ({ tasks }, { assignments }, { items }, bare arrays) all work.

import { useState } from 'react';
import {
  faBoxOpen,
  faBuilding,
  faCalendarCheck,
  faCircleCheck,
  faClipboardCheck,
  faHandHoldingHeart,
  faLocationDot,
  faPhone,
  faTruckFast,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatNumber, formatQuantity, formatShortDateTime, relativeTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import FoodImage from '@/components/ui/FoodImage';
import { apiFetch } from '@/utils/api';
import { useToast } from '@/components/ui/Toast';
import { InfoTile, ProgressSteps } from '@/components/dashboard/blocks';

export function asArray(data, keys = []) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  for (const key of keys) {
    if (Array.isArray(data[key])) return data[key];
  }
  for (const key of ['items', 'results', 'data', 'records']) {
    if (Array.isArray(data[key])) return data[key];
  }
  return [];
}

export function pick(obj, ...keys) {
  for (const key of keys) {
    const value = key.split('.').reduce((acc, part) => (acc == null ? acc : acc[part]), obj);
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
}

export function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/* ---------------- Assignment status flow ---------------- */

export const ASSIGNMENT_FLOW = ['assigned', 'accepted', 'on_the_way', 'arrived', 'collected', 'delivered'];

export const ASSIGNMENT_META = {
  assigned: { label: 'Assigned', tone: 'amber', next: 'accepted', action: 'Accept task', done: 'Task accepted' },
  pending: { label: 'Assigned', tone: 'amber', next: 'accepted', action: 'Accept task', done: 'Task accepted' },
  accepted: { label: 'Accepted', tone: 'green', next: 'on_the_way', action: 'Start journey', done: 'Marked on the way' },
  on_the_way: { label: 'On the way', tone: 'mint', next: 'arrived', action: 'I have arrived', done: 'Marked as arrived' },
  arrived: { label: 'Arrived', tone: 'mint', next: 'collected', action: 'Food collected', done: 'Food marked collected' },
  collected: { label: 'Collected', tone: 'dark', next: 'delivered', action: 'Mark delivered', done: 'Delivery confirmed' },
  delivered: { label: 'Delivered', tone: 'dark', next: null, action: null, done: 'Delivered' },
  completed: { label: 'Delivered', tone: 'dark', next: null, action: null, done: 'Delivered' },
  cancelled: { label: 'Cancelled', tone: 'red', next: null, action: null, done: 'Cancelled' },
  declined: { label: 'Declined', tone: 'red', next: null, action: null, done: 'Declined' },
};

export function assignmentMeta(status) {
  return (
    ASSIGNMENT_META[status] || {
      label: String(status || 'assigned').replaceAll('_', ' '),
      tone: 'slate',
      next: null,
      action: null,
      done: 'Updated',
    }
  );
}

export function isActiveTask(task) {
  return !['delivered', 'completed', 'cancelled', 'declined'].includes(task?.status);
}

export function normalizeTask(raw = {}) {
  const assignment = raw.assignment || raw;
  const donation = raw.donation || assignment.donation || {};
  const request = raw.request || assignment.request || {};
  const org = raw.organization || assignment.organization || request.organization || {};
  const donor = raw.donor || assignment.donor || request.donor || {};
  const status = pick(assignment, 'status') || pick(raw, 'status') || 'assigned';
  const quantity = pick(request, 'requestedQuantity', 'quantity') ?? pick(donation, 'quantity') ?? pick(assignment, 'quantity');
  const unit = pick(donation, 'quantityUnit', 'unit') || pick(assignment, 'quantityUnit', 'unit') || 'servings';
  return {
    raw,
    id: pick(assignment, '_id', 'id', 'assignmentId') || pick(raw, '_id', 'id', 'assignmentId'),
    requestId: pick(assignment, 'requestId', 'request._id') || pick(request, '_id', 'id'),
    status,
    title: pick(donation, 'title') || pick(assignment, 'donationTitle', 'title') || 'Food donation pickup',
    category: pick(donation, 'category'),
    imageUrl: pick(donation, 'imageUrl', 'image'),
    quantity,
    unit,
    pickupAddress:
      pick(donation, 'pickupAddress', 'address') || pick(assignment, 'pickupAddress', 'pickupLocation') || null,
    pickupArea: pick(donation, 'pickupArea', 'area') || pick(assignment, 'pickupArea', 'area') || 'Karachi',
    dropAddress:
      pick(org, 'address') || pick(assignment, 'dropAddress', 'deliveryAddress', 'dropoffAddress') || null,
    dropArea: pick(org, 'area') || pick(assignment, 'dropArea', 'deliveryArea') || null,
    orgName: pick(org, 'orgName', 'name') || pick(assignment, 'organizationName', 'orgName') || 'Welfare organization',
    donorName: pick(donor, 'name') || pick(donation, 'donorName') || pick(assignment, 'donorName') || 'FoodBridge donor',
    contactName:
      pick(request, 'pickupContactName') || pick(donor, 'name') || pick(assignment, 'contactName') || null,
    contactPhone:
      pick(request, 'pickupContactPhone') || pick(donor, 'phone') || pick(assignment, 'contactPhone', 'donorPhone') || null,
    orgPhone: pick(org, 'phone') || pick(assignment, 'organizationPhone', 'orgPhone') || null,
    windowStart: pick(donation, 'pickupWindowStart') || pick(assignment, 'pickupWindowStart', 'scheduledAt'),
    windowEnd: pick(donation, 'pickupWindowEnd') || pick(assignment, 'pickupWindowEnd', 'dueAt'),
    notes:
      pick(assignment, 'notes', 'instructions') ||
      pick(donation, 'specialInstructions') ||
      pick(request, 'collectionNotes') ||
      null,
    assignedAt: pick(assignment, 'assignedAt', 'createdAt') || pick(raw, 'createdAt'),
    updatedAt: pick(assignment, 'updatedAt', 'deliveredAt', 'completedAt'),
  };
}

export function taskSteps(status) {
  const labels = ['Assigned', 'Accepted', 'On the way', 'Arrived', 'Collected', 'Delivered'];
  const canonical = status === 'pending' ? 'assigned' : status === 'completed' ? 'delivered' : status;
  const index = ASSIGNMENT_FLOW.indexOf(canonical);
  if (index === -1) {
    return labels.map((label) => ({ label, state: 'bad' }));
  }
  return labels.map((label, i) => ({
    label,
    state: i < index || canonical === 'delivered' ? 'done' : i === index ? 'current' : 'todo',
  }));
}

export function OpsBadge({ status, className }) {
  const meta = assignmentMeta(status);
  return (
    <Badge tone={meta.tone} className={cn('capitalize', className)}>
      {meta.label}
    </Badge>
  );
}

export function TaskCard({ task, busyId, onAdvance, showAction = true }) {
  const meta = assignmentMeta(task.status);
  const busy = busyId === task.id;
  const windowText =
    task.windowStart || task.windowEnd
      ? `${task.windowStart ? formatShortDateTime(task.windowStart) : ''}${task.windowEnd ? ` – ${formatShortDateTime(task.windowEnd)}` : ''}`
      : 'Window shared by the organization';
  return (
    <article className="card overflow-hidden transition hover:shadow-lift">
      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start">
        <span className="relative hidden h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
          <FoodImage src={task.imageUrl || categoryImage(task.category)} alt={task.title} sizes="96px" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display text-[18px] font-bold text-ink">{task.title}</h3>
              <p className="mt-0.5 text-xs text-muted">
                {task.quantity != null ? `${formatQuantity(task.quantity, unitLabel(task.unit))} · ` : ''}
                {task.assignedAt ? `Assigned ${relativeTime(task.assignedAt)}` : 'Volunteer pickup task'}
              </p>
            </div>
            <OpsBadge status={task.status} />
          </div>

          <ProgressSteps steps={taskSteps(task.status)} className="mt-4" />

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <InfoTile
              icon={faLocationDot}
              label="Collect from"
              value={task.pickupAddress || `${task.pickupArea}, Karachi`}
              sub={task.donorName ? `Donor: ${task.donorName}` : null}
            />
            <InfoTile
              icon={faBuilding}
              label="Deliver to"
              value={task.orgName}
              sub={task.dropAddress || (task.dropArea ? `${task.dropArea}, Karachi` : 'Address shared by the organization')}
            />
            <InfoTile icon={faCalendarCheck} label="Pickup window" value={windowText} />
            <InfoTile
              icon={faPhone}
              label="Contact"
              value={task.contactName || task.orgName}
              sub={task.contactPhone || task.orgPhone || 'Phone shared after assignment'}
            />
          </div>

          {task.notes ? (
            <p className="mt-4 rounded-2xl border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-muted">
              <span className="font-semibold text-ink">Instructions: </span>
              {task.notes}
            </p>
          ) : null}
        </div>
      </div>

      {showAction ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-soft/60 px-5 py-4 sm:px-6">
          <p className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-muted">
            <Icon icon={task.status === 'delivered' || task.status === 'completed' ? faCircleCheck : faTruckFast} className="h-4 w-4 shrink-0 text-emerald" />
            {meta.next
              ? 'Update the status at each step so the organization can follow your progress.'
              : task.status === 'cancelled' || task.status === 'declined'
                ? 'This task is closed.'
                : 'Delivery confirmed. Thank you for helping.'}
          </p>
          {meta.next && onAdvance ? (
            <Button
              size="sm"
              className="min-h-11 px-5"
              loading={busy}
              disabled={Boolean(busyId)}
              aria-busy={busy}
              onClick={() => onAdvance(task)}
            >
              {!busy ? <Icon icon={faTruckFast} className="h-4 w-4" /> : null}
              {busy ? 'Updating…' : meta.action}
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

/* ---------------- Volunteers ---------------- */

export const VOLUNTEER_META = {
  pending: { label: 'Pending approval', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  active: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  suspended: { label: 'Suspended', tone: 'red' },
};

export function normalizeVolunteer(raw = {}) {
  const profile = raw.volunteerProfile || raw.profile || {};
  const user = raw.user || raw;
  const status =
    pick(raw, 'volunteerStatus', 'approvalStatus', 'status') ||
    pick(profile, 'status', 'approvalStatus') ||
    (raw.accountStatus === 'suspended' || user.accountStatus === 'suspended' ? 'suspended' : 'pending');
  return {
    raw,
    id: pick(raw, '_id', 'id', 'volunteerId', 'userId') || pick(user, '_id', 'id'),
    name: pick(user, 'name') || pick(raw, 'name') || 'Volunteer',
    email: pick(user, 'email') || pick(raw, 'email') || '',
    phone: pick(profile, 'phone') || pick(raw, 'phone') || pick(user, 'phone') || '',
    area: pick(profile, 'area') || pick(raw, 'area') || '',
    vehicleType: pick(profile, 'vehicleType', 'vehicle') || pick(raw, 'vehicleType', 'vehicle') || '',
    availability: pick(profile, 'availability') || pick(raw, 'availability') || '',
    status,
    tasksCompleted: num(pick(raw, 'tasksCompleted', 'completedTasks', 'deliveries') ?? pick(profile, 'tasksCompleted')),
    activeTasks: num(pick(raw, 'activeTasks', 'openTasks')),
    joinedAt: pick(raw, 'createdAt', 'joinedAt') || pick(user, 'createdAt'),
  };
}

export function VolunteerBadge({ status }) {
  const meta = VOLUNTEER_META[status] || { label: String(status || 'pending').replaceAll('_', ' '), tone: 'slate' };
  return (
    <Badge tone={meta.tone} className="capitalize">
      {meta.label}
    </Badge>
  );
}

/* ---------------- Distributions ---------------- */

export const DISTRIBUTION_METHODS = [
  { value: 'community_kitchen', label: 'Community kitchen' },
  { value: 'door_to_door', label: 'Door to door' },
  { value: 'distribution_point', label: 'Distribution point' },
  { value: 'partner_organization', label: 'Partner organization' },
  { value: 'other', label: 'Other' },
];

export function methodLabel(value) {
  return DISTRIBUTION_METHODS.find((m) => m.value === value)?.label || String(value || '—').replaceAll('_', ' ');
}

export function normalizeDistribution(raw = {}) {
  const donation = raw.donation || {};
  const org = raw.organization || {};
  const quantity = num(pick(raw, 'quantity', 'quantityDistributed', 'distributedQuantity', 'amount'), NaN);
  const total = num(
    pick(raw, 'totalQuantity', 'collectedQuantity', 'receivedQuantity') ?? pick(donation, 'quantity'),
    NaN
  );
  const remainingRaw = pick(raw, 'remainingQuantity', 'remaining');
  const remaining = remainingRaw != null ? num(remainingRaw, NaN) : Number.isFinite(total) && Number.isFinite(quantity) ? Math.max(0, total - quantity) : NaN;
  return {
    raw,
    id: pick(raw, '_id', 'id'),
    title: pick(donation, 'title') || pick(raw, 'donationTitle', 'title') || 'Food distribution',
    category: pick(donation, 'category') || pick(raw, 'category'),
    imageUrl: pick(donation, 'imageUrl') || pick(raw, 'imageUrl'),
    orgName: pick(org, 'orgName', 'name') || pick(raw, 'organizationName', 'orgName') || '',
    quantity,
    total,
    remaining,
    unit: pick(raw, 'quantityUnit', 'unit') || pick(donation, 'quantityUnit', 'unit') || 'servings',
    beneficiaries: num(pick(raw, 'beneficiaries', 'beneficiaryCount', 'peopleServed', 'distributedCount'), NaN),
    location: pick(raw, 'location', 'distributionLocation', 'area', 'address') || '',
    method: pick(raw, 'method', 'distributionMethod') || '',
    notes: pick(raw, 'notes', 'distributionNotes') || '',
    isPartial: Boolean(pick(raw, 'isPartial', 'partial')) || (Number.isFinite(remaining) && remaining > 0),
    status: pick(raw, 'status') || (Number.isFinite(remaining) && remaining > 0 ? 'partial' : 'completed'),
    createdAt: pick(raw, 'distributedAt', 'createdAt'),
    recordedBy: pick(raw, 'recordedByName', 'recordedBy.name') || '',
  };
}

export function DistributionCard({ record, showOrg = false }) {
  const pct =
    Number.isFinite(record.total) && record.total > 0 && Number.isFinite(record.quantity)
      ? Math.min(100, Math.round((record.quantity / record.total) * 100))
      : null;
  return (
    <article className="card p-5 transition hover:shadow-lift sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="relative hidden h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
          <FoodImage src={record.imageUrl || categoryImage(record.category)} alt={record.title} sizes="64px" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display text-[17px] font-bold text-ink">{record.title}</h3>
              <p className="mt-0.5 text-xs text-muted">
                {showOrg && record.orgName ? `${record.orgName} · ` : ''}
                {record.createdAt ? formatShortDateTime(record.createdAt) : 'Distribution record'}
                {record.recordedBy ? ` · Recorded by ${record.recordedBy}` : ''}
              </p>
            </div>
            <Badge tone={record.isPartial ? 'amber' : 'dark'}>
              {record.isPartial ? 'Partial distribution' : 'Fully distributed'}
            </Badge>
          </div>

          <dl className="mt-4 grid gap-2.5 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                <Icon icon={faBoxOpen} className="h-3.5 w-3.5 text-emerald" /> Distributed
              </dt>
              <dd className="num mt-0.5 font-semibold text-ink">
                {Number.isFinite(record.quantity) ? formatQuantity(record.quantity, unitLabel(record.unit)) : '—'}
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                <Icon icon={faClipboardCheck} className="h-3.5 w-3.5 text-emerald" /> Remaining
              </dt>
              <dd className="num mt-0.5 font-semibold text-ink">
                {Number.isFinite(record.remaining) ? formatQuantity(record.remaining, unitLabel(record.unit)) : '—'}
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                <Icon icon={faUsers} className="h-3.5 w-3.5 text-emerald" /> Beneficiaries
              </dt>
              <dd className="num mt-0.5 font-semibold text-ink">
                {Number.isFinite(record.beneficiaries) ? formatNumber(record.beneficiaries) : '—'}
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                <Icon icon={faHandHoldingHeart} className="h-3.5 w-3.5 text-emerald" /> Method
              </dt>
              <dd className="mt-0.5 font-semibold capitalize text-ink">{methodLabel(record.method)}</dd>
            </div>
          </dl>

          {pct != null ? (
            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>
                  {formatQuantity(record.quantity, unitLabel(record.unit))} of{' '}
                  {formatQuantity(record.total, unitLabel(record.unit))} distributed
                </span>
                <span className="num text-softemerald">{pct}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-soft" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Share distributed">
                <div className="h-full rounded-full bg-gradient-to-r from-goldmuted via-gold to-emeralddeep transition-[width] duration-700" style={{ width: `${pct}%` }} />
              </div>
            </div>
          ) : null}

          {record.location ? (
            <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted">
              <Icon icon={faLocationDot} className="h-3.5 w-3.5 shrink-0 text-emerald" />
              {record.location}
            </p>
          ) : null}
          {record.notes ? <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-muted">{record.notes}</p> : null}
        </div>
      </div>
    </article>
  );
}


/* Advance one assignment to its next status with loading + toast feedback.
   Contract: PATCH /api/volunteer/tasks { assignmentId, status }. */
export function useTaskAdvance(reload) {
  const toast = useToast();
  const [busyId, setBusyId] = useState('');
  async function advance(task) {
    const meta = assignmentMeta(task.status);
    if (!meta.next || busyId) return;
    setBusyId(task.id);
    try {
      const res = await apiFetch('/api/volunteer/tasks', {
        method: 'PATCH',
        body: { assignmentId: task.id, status: meta.next },
      });
      toast.success(meta.done, res.message || `"${task.title}" is now ${assignmentMeta(meta.next).label.toLowerCase()}.`);
      await reload?.({ silent: true });
    } catch (err) {
      toast.error('Could not update task', err.message);
    } finally {
      setBusyId('');
    }
  }
  return { busyId, advance };
}
