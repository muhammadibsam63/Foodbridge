'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  faBoxOpen,
  faCircleCheck,
  faClipboardList,
  faLocationDot,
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
import { Input, Select, Textarea } from '@/components/ui/primitives';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  DISTRIBUTION_METHODS,
  DistributionCard,
  asArray,
  normalizeDistribution,
  pick,
} from '@/components/volunteer/ops';

export default function WelfareDistributionPage() {
  const toast = useToast();
  const [tab, setTab] = useState('to_record');
  const approved = useFetch('/api/requests?status=approved&limit=50');
  const completed = useFetch('/api/requests?status=completed&limit=50');
  const recordsFetch = useFetch('/api/welfare/distributions');

  const pickedUp = (approved.data?.requests || []).filter((r) => r.donation?.status === 'picked_up');
  const history = completed.data?.requests || [];
  const records = asArray(recordsFetch.data, ['distributions', 'records']).map(normalizeDistribution);
  const recordBeneficiaries = records.reduce(
    (sum, r) => sum + (Number.isFinite(r.beneficiaries) ? r.beneficiaries : 0),
    0
  );
  const legacyPeopleServed = history.reduce((sum, r) => sum + (Number(r.distributedCount) || 0), 0);
  const peopleServed = records.length ? recordBeneficiaries : legacyPeopleServed;
  const withCount = history.filter((r) => r.distributedCount != null).length;

  const [target, setTarget] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [count, setCount] = useState('');
  const [location, setLocation] = useState('');
  const [method, setMethod] = useState('community_kitchen');
  const [notes, setNotes] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function totalFor(request) {
    const total = Number(request?.requestedQuantity ?? request?.donation?.quantity);
    return Number.isFinite(total) && total > 0 ? total : null;
  }

  function alreadyDistributed(request) {
    if (!request) return 0;
    return records
      .filter((record) => {
        const raw = record.raw || {};
        const requestId = pick(raw, 'requestId', 'request._id', 'request');
        const donationId = pick(raw, 'donationId', 'donation._id', 'donation');
        return requestId === request._id || (donationId && donationId === request.donation?._id);
      })
      .reduce((sum, record) => sum + (Number.isFinite(record.quantity) ? record.quantity : 0), 0);
  }

  function openDialog(request) {
    const total = totalFor(request);
    const remaining = total != null ? Math.max(0, total - alreadyDistributed(request)) : null;
    setTarget(request);
    setQuantity(remaining != null && remaining > 0 ? String(remaining) : '');
    setCount('');
    setLocation('');
    setMethod('community_kitchen');
    setNotes('');
    setDialogError('');
  }

  const targetTotal = target ? totalFor(target) : null;
  const targetAlready = target ? alreadyDistributed(target) : 0;
  const targetRemainingBefore = targetTotal != null ? Math.max(0, targetTotal - targetAlready) : null;
  const quantityNumber = quantity === '' ? NaN : Number(quantity);
  const remainingAfter =
    targetRemainingBefore != null && Number.isFinite(quantityNumber)
      ? Math.max(0, targetRemainingBefore - quantityNumber)
      : null;
  const isPartial = remainingAfter != null && remainingAfter > 0;
  const targetUnit = target?.donation?.quantityUnit || 'servings';

  async function submitDistribution() {
    if (!target || submitting) return;
    setDialogError('');
    if (!Number.isFinite(quantityNumber) || quantityNumber <= 0) {
      setDialogError('Enter how much food was distributed.');
      return;
    }
    if (targetRemainingBefore != null && quantityNumber > targetRemainingBefore) {
      setDialogError(
        `That is more than the remaining ${formatQuantity(targetRemainingBefore, unitLabel(targetUnit))}.`
      );
      return;
    }
    if (count === '' || !Number.isInteger(Number(count)) || Number(count) < 1) {
      setDialogError('Enter how many people were served (at least 1).');
      return;
    }
    if (location.trim().length < 3) {
      setDialogError('Enter where the food was distributed.');
      return;
    }
    setSubmitting(true);
    const beneficiaries = Number(count);
    try {
      let res;
      try {
        // Contract: POST /api/welfare/distributions (partial distributions
        // allowed). Backend schema (lib/volunteer.js distributionCreateSchema,
        // plain z.object so unknown keys would be stripped) expects exactly:
        // { donationId, quantityDistributed, beneficiaries, location, method,
        //   area?, notes?, evidenceUrl? }.
        res = await apiFetch('/api/welfare/distributions', {
          method: 'POST',
          body: {
            donationId: target.donation?._id,
            quantityDistributed: quantityNumber,
            beneficiaries,
            location: location.trim(),
            method,
            notes: notes.trim(),
          },
        });
      } catch (err) {
        // If the distributions endpoint is not live yet, a full distribution
        // can still complete through the existing request endpoint. A partial
        // one must not silently complete the donation, so it errors honestly.
        if (![404, 405].includes(err.status) || isPartial) throw err;
        res = await apiFetch(`/api/requests/${target._id}/complete`, {
          method: 'POST',
          body: { distributionNotes: notes.trim(), distributedCount: beneficiaries },
        });
      }
      toast.success(
        isPartial ? 'Partial distribution recorded' : 'Distribution recorded',
        res.message ||
          (isPartial
            ? `${formatQuantity(remainingAfter, unitLabel(targetUnit))} still remains to distribute.`
            : 'This donation is now complete.')
      );
      setTarget(null);
      approved.reload({ silent: true });
      completed.reload({ silent: true });
      recordsFetch.reload({ silent: true });
    } catch (err) {
      const message = err.fields ? Object.values(err.fields)[0] : err.message;
      setDialogError(message);
      toast.error('Could not record distribution', message);
    } finally {
      setSubmitting(false);
    }
  }

  const loading = tab === 'to_record' ? approved.loading : tab === 'records' ? recordsFetch.loading : completed.loading;
  const error = tab === 'to_record' ? approved.error : tab === 'records' ? recordsFetch.error : completed.error;
  const items = tab === 'to_record' ? pickedUp : history;

  return (
    <div>
      <PageHeader
        eyebrow="Distribution"
        title="Distribution history"
        description="Record how picked-up food was distributed — in full or in parts. Every record updates the remaining quantity and the public impact numbers."
      />

      <Stagger className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Waiting to record" value={pickedUp.length} icon={faClipboardList} tone={pickedUp.length > 0 ? 'amber' : 'mint'} hint="Picked up, distribution not finished yet" />
        <StatCard
          label="Distributions recorded"
          value={records.length || history.length}
          icon={faCircleCheck}
          tone="forest"
          hint={records.length ? 'Including partial distributions' : 'Completed donations in your history'}
        />
        <StatCard
          label="Beneficiaries served"
          value={peopleServed}
          icon={faUsers}
          tone="white"
          hint={
            records.length
              ? 'From your distribution records'
              : withCount
                ? `From ${withCount} distribution${withCount === 1 ? '' : 's'} with a count`
                : 'Add a count when you record distribution'
          }
        />
      </Stagger>

      <Tabs
        tabs={[
          { value: 'to_record', label: 'Ready to record', count: pickedUp.length },
          { value: 'records', label: 'Distribution records', count: records.length },
          { value: 'history', label: 'Completed', count: history.length },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-5 w-full sm:w-fit"
      />

      {loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : error ? (
        <ErrorCard
          message={error}
          onRetry={() =>
            tab === 'to_record' ? approved.reload() : tab === 'records' ? recordsFetch.reload() : completed.reload()
          }
        />
      ) : tab === 'records' ? (
        records.length === 0 ? (
          <EmptyState
            icon={faBoxOpen}
            title="No distribution records yet"
            description="Each full or partial distribution you record is kept here with quantity, beneficiaries, location and method."
            action={
              <Button variant="outline" onClick={() => setTab('to_record')}>
                <Icon icon={faClipboardList} className="h-4 w-4" />
                Record a distribution
              </Button>
            }
          />
        ) : (
          <Stagger depKey="records" className="space-y-4">
            {records.map((record) => (
              <DistributionCard key={record.id} record={record} />
            ))}
          </Stagger>
        )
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
            const total = totalFor(r);
            const already = alreadyDistributed(r);
            const remaining = total != null ? Math.max(0, total - already) : null;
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
                        {already > 0 && remaining > 0 ? <Badge tone="amber">Partially distributed</Badge> : null}
                        <StatusBadge status={r.status} />
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-2.5 text-[13px] sm:grid-cols-3">
                      <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Requested</dt>
                        <dd className="num mt-0.5 font-semibold text-ink">{formatQuantity(r.requestedQuantity, unitLabel(d?.quantityUnit || ''))}</dd>
                      </div>
                      <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Remaining to distribute</dt>
                        <dd className="num mt-0.5 font-semibold text-ink">
                          {remaining != null ? formatQuantity(remaining, unitLabel(d?.quantityUnit || '')) : '—'}
                          {already > 0 ? (
                            <span className="block text-[11px] font-medium text-muted">
                              {formatQuantity(already, unitLabel(d?.quantityUnit || ''))} already distributed
                            </span>
                          ) : null}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                          {r.status === 'completed' ? 'Completed' : 'Pickup verified'}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {r.status === 'completed'
                            ? r.completedAt
                              ? formatDateTime(r.completedAt)
                              : '—'
                            : r.pickedUpAt
                              ? formatShortDateTime(r.pickedUpAt)
                              : '—'}
                        </dd>
                      </div>
                    </dl>

                    {r.status === 'completed' ? (
                      <div className="mt-4 rounded-2xl border border-emerald-100 bg-mint/50 px-4 py-3.5 text-[13px] leading-relaxed text-softemerald">
                        <p className="flex flex-wrap items-center gap-1.5 font-bold">
                          <Icon icon={faCircleCheck} className="h-4 w-4" /> Distribution recorded
                          {r.distributedCount != null ? (
                            <span className="num inline-flex items-center gap-1 font-semibold">
                              · <Icon icon={faUsers} className="h-3.5 w-3.5" /> {formatNumber(r.distributedCount)} people served
                            </span>
                          ) : null}
                        </p>
                        {r.distributionNotes ? <p className="mt-1.5 whitespace-pre-line text-softemerald/85">{r.distributionNotes}</p> : null}
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Button className="min-h-11" onClick={() => openDialog(r)}>
                          <Icon icon={faBoxOpen} className="h-4 w-4" />
                          Record distribution
                        </Button>
                        <p className="text-xs leading-relaxed text-muted">
                          You can record part of the food now and the rest later. If pickup is not verified yet,{' '}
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
        description={target ? `How was "${target.donation?.title}" handed out?` : ''}
        size="md"
        footer={
          <>
            <Button variant="outline" className="min-h-11" onClick={() => setTarget(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button className="min-h-11" onClick={submitDistribution} loading={submitting} disabled={submitting} aria-busy={submitting}>
              {submitting ? 'Recording…' : isPartial ? 'Record partial distribution' : 'Complete distribution'}
            </Button>
          </>
        }
      >
        <FormAlert message={dialogError} className="mb-4" />
        <div className="space-y-4">
          {targetRemainingBefore != null ? (
            <div className="rounded-2xl border border-emerald-100 bg-mint/50 px-4 py-3.5 text-[13px] leading-relaxed text-softemerald">
              <p className="num font-bold">
                Remaining: {formatQuantity(targetRemainingBefore, unitLabel(targetUnit))}
                {targetAlready > 0
                  ? ` · ${formatQuantity(targetAlready, unitLabel(targetUnit))} already distributed`
                  : ''}
              </p>
              <p className="mt-0.5">
                {isPartial
                  ? `This is a partial distribution. ${formatQuantity(remainingAfter, unitLabel(targetUnit))} will remain for later.`
                  : 'Recording the full remaining quantity completes this donation.'}
              </p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="dist-quantity"
              label={`Quantity distributed (${unitLabel(targetUnit)})`}
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              disabled={submitting}
              className="num"
              placeholder="e.g. 50"
              hint="Less than the remaining quantity records a partial distribution."
            />
            <Input
              id="dist-count"
              label="Beneficiaries"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              disabled={submitting}
              className="num"
              placeholder="e.g. 85"
              hint="People who received food in this distribution."
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {[25, 50, 100, 200].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCount(String(n))}
                aria-pressed={count === String(n)}
                disabled={submitting}
                className={
                  count === String(n)
                    ? 'num min-h-10 rounded-full border border-forest bg-forest px-3.5 text-xs font-bold text-white transition active:scale-95'
                    : 'num min-h-10 rounded-full border border-line bg-graphite px-3.5 text-xs font-semibold text-ink transition hover:border-emerald/50 hover:text-softemerald active:scale-95'
                }
              >
                {n} people
              </button>
            ))}
          </div>

          <Input
            id="dist-location"
            label="Distribution location"
            icon={faLocationDot}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={submitting}
            maxLength={200}
            placeholder="e.g. Community kitchen, Lyari"
          />
          <Select
            id="dist-method"
            label="Distribution method"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            disabled={submitting}
          >
            {DISTRIBUTION_METHODS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
          <Textarea
            id="dist-notes"
            label="Distribution notes (optional)"
            rows={3}
            maxLength={400}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={submitting}
            className="resize-none"
            placeholder="Where and how the food was shared, e.g. served at the community kitchen on Friday evening."
            hint={`${notes.length} / 400 characters`}
          />
          <p className="flex items-start gap-2 rounded-2xl border border-line bg-canvas px-3.5 py-3 text-[12px] leading-relaxed text-muted">
            <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
            {isPartial
              ? 'The donation stays open until the remaining quantity is distributed.'
              : 'This completes the donation and the donor is notified.'}
          </p>
        </div>
      </Modal>
    </div>
  );
}
