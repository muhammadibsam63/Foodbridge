'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  faBoxOpen,
  faCircleCheck,
  faClipboardList,
  faTruckFast,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatDateTime, formatNumber, formatQuantity, formatShortDateTime } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, FormAlert } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Modal from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import { Input, Textarea } from '@/components/ui/primitives';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

export default function WelfareDistributionPage() {
  const toast = useToast();
  const [tab, setTab] = useState('to_record');
  const approved = useFetch('/api/requests?status=approved&limit=50');
  const completed = useFetch('/api/requests?status=completed&limit=50');

  const pickedUp = (approved.data?.requests || []).filter((r) => r.donation?.status === 'picked_up');
  const history = completed.data?.requests || [];
  const peopleServed = history.reduce((sum, r) => sum + (Number(r.distributedCount) || 0), 0);
  const withCount = history.filter((r) => r.distributedCount != null).length;

  const [target, setTarget] = useState(null);
  const [notes, setNotes] = useState('');
  const [count, setCount] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function openDialog(request) {
    setTarget(request);
    setNotes('');
    setCount('');
    setDialogError('');
  }

  async function submitDistribution() {
    if (!target) return;
    setSubmitting(true);
    setDialogError('');
    try {
      const res = await apiFetch(`/api/requests/${target._id}/complete`, {
        method: 'POST',
        body: { distributionNotes: notes, distributedCount: count === '' ? undefined : Number(count) },
      });
      toast.success('Distribution recorded', res.message);
      setTarget(null);
      approved.reload({ silent: true });
      completed.reload({ silent: true });
    } catch (err) {
      if (err.fields) setDialogError(Object.values(err.fields)[0]);
      else setDialogError(err.message);
      toast.error('Could not record distribution', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const loading = tab === 'to_record' ? approved.loading : completed.loading;
  const error = tab === 'to_record' ? approved.error : completed.error;
  const items = tab === 'to_record' ? pickedUp : history;

  return (
    <div>
      <PageHeader
        eyebrow="Distribution"
        title="Distribution history"
        description="Record how picked-up food was distributed. Recording distribution completes the donation and updates the public impact numbers."
      />

      <Stagger className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Waiting to record" value={pickedUp.length} icon={faClipboardList} tone={pickedUp.length > 0 ? 'amber' : 'mint'} hint="Picked up, distribution not recorded yet" />
        <StatCard label="Distributions recorded" value={history.length} icon={faCircleCheck} tone="forest" hint="Completed donations in your history" />
        <StatCard
          label="People served (recorded)"
          value={peopleServed}
          icon={faUsers}
          tone="white"
          hint={withCount ? `From ${withCount} distribution${withCount === 1 ? '' : 's'} with a count` : 'Add a count when you record distribution'}
        />
      </Stagger>

      <Tabs
        tabs={[
          { value: 'to_record', label: 'Ready to record', count: pickedUp.length },
          { value: 'history', label: 'Distribution history', count: history.length },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-5 w-full sm:w-fit"
      />

      {loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => (tab === 'to_record' ? approved.reload() : completed.reload())} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={faBoxOpen}
          title={tab === 'to_record' ? 'No pickups waiting for distribution' : 'No distributions recorded yet'}
          description={
            tab === 'to_record'
              ? 'After you verify a pickup with the donor code or QR token, the donation appears here so you can record how the food was handed out.'
              : 'Completed distributions are kept here with notes and the number of people served.'
          }
          action={
            <Button href="/welfare/pickups" variant="outline">
              <Icon icon={faTruckFast} className="h-4 w-4" />
              Open pickup management
            </Button>
          }
        />
      ) : (
        <Stagger depKey={tab} className="space-y-4">
          {items.map((r) => {
            const d = r.donation;
            return (
              <article key={r._id} className="card p-5 transition hover:shadow-lift sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <span className="relative hidden h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
                    <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="64px" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-[17px] font-bold text-ink">{d?.title || 'Donation'}</h3>
                        <p className="mt-0.5 text-xs text-muted">
                          {d ? `${formatQuantity(d.quantity, unitLabel(d.quantityUnit))} · ${d.pickupArea}, Karachi` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {r.organization?.orgName ? <Badge tone="mint">{r.organization.orgName}</Badge> : null}
                        <StatusBadge status={r.status} />
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-2.5 text-[13px] sm:grid-cols-3">
                      <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Requested</dt>
                        <dd className="num mt-0.5 font-semibold text-ink">{formatQuantity(r.requestedQuantity, unitLabel(d?.quantityUnit || ''))}</dd>
                      </div>
                      <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Pickup verified</dt>
                        <dd className="mt-0.5 font-semibold text-ink">{r.pickedUpAt ? formatShortDateTime(r.pickedUpAt) : '—'}</dd>
                      </div>
                      <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Completed</dt>
                        <dd className="mt-0.5 font-semibold text-ink">{r.completedAt ? formatDateTime(r.completedAt) : 'Not yet'}</dd>
                      </div>
                    </dl>

                    {r.status === 'completed' ? (
                      <div className="mt-4 rounded-2xl border border-emerald-100 bg-mint/50 px-4 py-3.5 text-[13px] leading-relaxed text-forest">
                        <p className="flex flex-wrap items-center gap-1.5 font-bold">
                          <Icon icon={faCircleCheck} className="h-4 w-4" /> Distribution recorded
                          {r.distributedCount != null ? (
                            <span className="num inline-flex items-center gap-1 font-semibold">
                              · <Icon icon={faUsers} className="h-3.5 w-3.5" /> {formatNumber(r.distributedCount)} people served
                            </span>
                          ) : null}
                        </p>
                        {r.distributionNotes ? <p className="mt-1.5 whitespace-pre-line text-forest/85">{r.distributionNotes}</p> : null}
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Button className="min-h-11" onClick={() => openDialog(r)}>
                          <Icon icon={faBoxOpen} className="h-4 w-4" />
                          Record distribution
                        </Button>
                        <p className="text-xs leading-relaxed text-muted">
                          Verify the pickup first. If you have not verified it yet,{' '}
                          <Link href="/welfare/verify" className="link">
                            enter the donor code here
                          </Link>
                          .
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </Stagger>
      )}

      <Modal
        open={!!target}
        onClose={() => (!submitting ? setTarget(null) : null)}
        title="Record distribution"
        description={target ? `How was "${target.donation?.title}" handed out? This completes the donation.` : ''}
        size="md"
        footer={
          <>
            <Button variant="outline" className="min-h-11" onClick={() => setTarget(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button className="min-h-11" onClick={submitDistribution} loading={submitting}>
              {submitting ? 'Completing…' : 'Complete donation'}
            </Button>
          </>
        }
      >
        <FormAlert message={dialogError} className="mb-4" />
        <div className="space-y-4">
          <div>
            <Input
              id="dist-count"
              label="People served (optional)"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="num"
              placeholder="e.g. 85"
              hint="An estimate is fine. It helps report the real reach of the platform."
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[25, 50, 100, 200].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCount(String(n))}
                  aria-pressed={count === String(n)}
                  className={
                    count === String(n)
                      ? 'num min-h-10 rounded-full border border-forest bg-forest px-3.5 text-xs font-bold text-white transition active:scale-95'
                      : 'num min-h-10 rounded-full border border-line bg-white px-3.5 text-xs font-semibold text-ink transition hover:border-emerald/50 hover:text-forest active:scale-95'
                  }
                >
                  {n} people
                </button>
              ))}
            </div>
          </div>
          <Textarea
            id="dist-notes"
            label="Distribution notes (optional)"
            rows={3}
            maxLength={400}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="resize-none"
            placeholder="Where and how the food was shared, e.g. served at the community kitchen on Friday evening."
            hint={`${notes.length} / 400 characters`}
          />
          <p className="flex items-start gap-2 rounded-2xl border border-line bg-canvas px-3.5 py-3 text-[12px] leading-relaxed text-muted">
            <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
            This action is final. The donation moves to Completed and the donor is notified.
          </p>
        </div>
      </Modal>
    </div>
  );
}
