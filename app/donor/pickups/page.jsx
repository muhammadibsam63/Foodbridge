'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  faArrowRight,
  faCalendarCheck,
  faCircleCheck,
  faClock,
  faCopy,
  faLocationDot,
  faPhone,
  faQrcode,
  faRotateRight,
  faShieldHalved,
  faTruckFast,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime, timeUntil } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, ProgressSteps } from '@/components/dashboard/blocks';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

function stepsFor(item) {
  const d = item.donation;
  const ready = ['active', 'expired', 'used', 'revoked'].includes(item.status);
  const verified = item.status === 'used';
  const completed = d?.status === 'completed';
  return [
    { label: 'Request accepted', state: 'done' },
    {
      label: 'Ready for pickup',
      state: ready ? 'done' : 'current',
      at: item.issuedAt ? formatShortDateTime(item.issuedAt) : null,
    },
    {
      label: 'Pickup verified',
      state: verified ? 'done' : item.status === 'revoked' ? 'bad' : ready ? 'current' : 'todo',
      at: item.usedAt ? formatShortDateTime(item.usedAt) : null,
    },
    {
      label: 'Distribution recorded',
      state: completed ? 'done' : verified ? 'current' : 'todo',
    },
  ];
}

function PickupCard({ item, onReady, busy }) {
  const toast = useToast();
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const expired = item.status === 'expired' || (item.status === 'active' && item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now());
  const live = item.status === 'active' && !expired;

  useEffect(() => {
    let cancelled = false;
    if (live && item.qrPayload) {
      import('qrcode')
        .then((mod) => mod.toDataURL(item.qrPayload, { width: 220, margin: 1, color: { dark: '#075C42', light: '#ffffff' } }))
        .then((url) => {
          if (!cancelled) setQr(url);
        })
        .catch(() => setQr(''));
    } else {
      setQr('');
    }
    return () => {
      cancelled = true;
    };
  }, [live, item.qrPayload]);

  const d = item.donation;
  const org = item.organization;
  const request = item.request;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(String(item.code));
      setCopied(true);
      toast.success('Pickup code copied', 'Share it with the organization at handover.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy the code', 'Please read the code from the screen instead.');
    }
  }

  return (
    <article className="card overflow-hidden transition hover:shadow-lift">
      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span className="relative hidden h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
            <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="80px" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-[17px] font-bold text-ink">{d?.title || 'Donation'}</h3>
              {expired ? <Badge tone="amber">Code expired</Badge> : <StatusBadge status={item.status} />}
              {d?.status ? <StatusBadge status={d.status} /> : null}
            </div>
            <p className="mt-1 text-xs text-muted">
              {d ? `${formatQuantity(d.quantity, unitLabel(d.quantityUnit))} · ${d.pickupArea}, Karachi` : ''}
            </p>

            <ProgressSteps steps={stepsFor(item)} className="mt-4" />

            <div className="mt-4 grid gap-2.5 text-[13px] text-ink/85 sm:grid-cols-2">
              <p className="flex items-start gap-2">
                <Icon icon={faTruckFast} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                <span>
                  <span className="font-semibold">{org?.orgName || 'Organization'}</span>
                  {org?.area ? <span className="text-muted"> · {org.area}</span> : null}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Icon icon={faCalendarCheck} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                <span>Pickup window: {d ? `${formatShortDateTime(d.pickupWindowStart)} – ${formatShortDateTime(d.pickupWindowEnd)}` : '—'}</span>
              </p>
              <p className="flex items-start gap-2">
                <Icon icon={faLocationDot} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                <span>{d?.pickupAddress || d?.pickupArea}</span>
              </p>
              <p className="flex items-start gap-2">
                <Icon icon={faPhone} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                <span>
                  {request?.pickupContactName || org?.contactPerson || 'Contact'}
                  {request?.pickupContactPhone ? ` · ${request.pickupContactPhone}` : ''}
                </span>
              </p>
            </div>

            {d?.specialInstructions ? (
              <p className="mt-3 rounded-2xl border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">Your instructions: </span>
                {d.specialInstructions}
              </p>
            ) : null}

            {item.kind === 'awaiting_ready' ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button className="min-h-11" onClick={() => onReady(item.requestId)} loading={busy}>
                  {!busy ? <Icon icon={faQrcode} className="h-4 w-4" /> : null}
                  {busy ? 'Generating code…' : 'Mark ready for pickup'}
                </Button>
                <p className="max-w-sm text-xs leading-relaxed text-muted">
                  This creates a one-time pickup code and notifies the organization that the food is ready.
                </p>
              </div>
            ) : null}

            {expired ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button variant="outline" className="min-h-11" onClick={() => onReady(item.requestId, true)} loading={busy}>
                  {!busy ? <Icon icon={faRotateRight} className="h-4 w-4" /> : null}
                  {busy ? 'Generating…' : 'Generate a new code'}
                </Button>
                <p className="max-w-sm text-xs leading-relaxed text-muted">The old code no longer works. A new code keeps the same expiry rule.</p>
              </div>
            ) : null}

            {item.status === 'used' ? (
              <p className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-mint/60 px-4 py-3 text-[13px] leading-relaxed text-softemerald">
                <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Pickup verified {item.usedAt ? `on ${formatDateTime(item.usedAt)}` : ''} via {item.method === 'qr' ? 'QR code' : '6-digit code'}.
                  {d?.status === 'picked_up'
                    ? ' Waiting for the organization to record the distribution.'
                    : d?.status === 'completed'
                      ? ' Distribution was recorded. This donation is complete.'
                      : ''}
                </span>
              </p>
            ) : null}

            {item.status === 'revoked' ? (
              <p className="mt-4 rounded-2xl border border-[#EFC4BE] bg-[#FBEAE7] px-4 py-3 text-[13px] leading-relaxed text-[#B23A2E]">
                This pickup code was revoked because the donation was cancelled.
              </p>
            ) : null}

            <Link
              href={`/donor/donations/${d?._id}`}
              className="group mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-[13px] font-semibold text-emerald transition hover:text-softemerald"
            >
              View donation details
              <Icon icon={faArrowRight} className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {live ? (
          <div className="relative w-full shrink-0 overflow-hidden rounded-3xl bg-gradient-to-br from-forest-900 via-forest to-emerald p-5 text-white shadow-lift lg:w-[264px]">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-fresh/25 blur-2xl" aria-hidden="true" />
            <div className="relative">
              <p className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-50">One-time pickup code</p>
              <p className="num mt-2 text-center font-display text-[38px] font-extrabold leading-none tracking-[0.22em] text-white">{item.code}</p>
              {qr ? (
                <div className="mx-auto mt-4 w-fit rounded-2xl bg-graphite p-2.5 shadow-soft">
                  <img src={qr} alt="Pickup QR code" width={144} height={144} className="h-36 w-36" />
                </div>
              ) : (
                <div className="mx-auto mt-4 flex h-36 w-36 items-center justify-center rounded-2xl bg-white/10 text-emerald-50">
                  <Icon icon={faQrcode} className="h-10 w-10" />
                </div>
              )}
              <button
                type="button"
                onClick={copyCode}
                className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white/15 text-sm font-semibold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/25 active:scale-[0.98]"
              >
                <Icon icon={copied ? faCircleCheck : faCopy} className="h-4 w-4" />
                {copied ? 'Code copied' : 'Copy code'}
              </button>
              <button
                type="button"
                onClick={() => onReady(item.requestId, true)}
                disabled={busy}
                className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white/90 ring-1 ring-white/25 transition hover:bg-white/10 disabled:opacity-60"
              >
                <Icon icon={faRotateRight} className="h-4 w-4" />
                {busy ? 'Generating…' : 'Generate a new code'}
              </button>
              <p className="mt-3 text-center text-[12px] font-medium leading-relaxed text-emerald-50">
                {item.expiresAt ? `Valid until ${formatShortDateTime(item.expiresAt)} (${timeUntil(item.expiresAt)})` : ''}
              </p>
              <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-white/10 px-3 py-2.5 text-[11px] leading-relaxed text-white/80">
                <Icon icon={faClock} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Show this code or QR at handover. The organization enters it in Pickup Verification. It works only once.
              </p>
            </div>
          </div>
        ) : null}

        {item.kind === 'awaiting_ready' ? (
          <div className="flex w-full shrink-0 items-center justify-center rounded-3xl border border-dashed border-line bg-canvas p-6 text-center lg:w-[220px]">
            <div>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-softemerald">
                <Icon icon={faQrcode} className="h-6 w-6" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink">No code yet</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">Mark ready to generate the one-time pickup code.</p>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default function DonorPickupsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/pickups');
  const [tab, setTab] = useState('active');
  const [busyId, setBusyId] = useState('');

  const all = data?.pickups || [];
  const filtered = all.filter((item) => {
    if (tab === 'active') return ['awaiting_ready', 'active', 'expired'].includes(item.status);
    if (tab === 'used') return item.status === 'used';
    return item.status === 'revoked';
  });

  const counts = {
    active: all.filter((i) => ['awaiting_ready', 'active', 'expired'].includes(i.status)).length,
    used: all.filter((i) => i.status === 'used').length,
    closed: all.filter((i) => i.status === 'revoked').length,
  };

  async function markReady(requestId, regenerate = false) {
    setBusyId(requestId);
    try {
      const res = await apiFetch(`/api/requests/${requestId}/ready`, { method: 'POST', body: { regenerate } });
      toast.success('Pickup code ready', res.message);
      reload();
    } catch (err) {
      toast.error('Could not generate pickup code', err.message);
      reload();
    } finally {
      setBusyId('');
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Pickup status"
        title="Pickup status"
        description="Mark accepted donations ready, then show the one-time code or QR to the organization at handover. Each code works once and expires automatically."
      />

      <Tabs
        tabs={[
          { value: 'active', label: 'In progress', count: counts.active },
          { value: 'used', label: 'Verified pickups', count: counts.used },
          { value: 'closed', label: 'Closed codes', count: counts.closed },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-5 w-full sm:w-fit"
      />

      {loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={faCircleCheck}
          title={tab === 'active' ? 'No pickups in progress' : tab === 'used' ? 'No verified pickups yet' : 'No closed pickup codes'}
          description={
            tab === 'active'
              ? 'Accepted donations appear here. When you accept a request from a welfare organization, mark it ready to generate the one-time code.'
              : 'Verified and closed pickups are kept here for your records.'
          }
          action={
            <Button href="/donor/requests" variant="outline">
              View incoming requests
            </Button>
          }
        />
      ) : (
        <Stagger depKey={tab} className="space-y-4">
          {filtered.map((item) => (
            <PickupCard key={`${item.kind}-${item._id || item.requestId}`} item={item} onReady={markReady} busy={busyId === item.requestId} />
          ))}
        </Stagger>
      )}
    </div>
  );
}
