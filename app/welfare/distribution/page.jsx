'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle2, PackageCheck, Users } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatDateTime, formatQuantity, formatShortDateTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Modal from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

export default function WelfareDistributionPage() {
  const toast = useToast();
  const [tab, setTab] = useState('to_record');
  const approved = useFetch('/api/requests?status=approved&limit=50');
  const completed = useFetch('/api/requests?status=completed&limit=50');

  const pickedUp = (approved.data?.requests || []).filter((r) => r.donation?.status === 'picked_up');
  const history = completed.data?.requests || [];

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
        <PageLoader label="Loading distributions…" />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => (tab === 'to_record' ? approved.reload() : completed.reload())}>Try again</Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title={tab === 'to_record' ? 'No pickups waiting for distribution' : 'No distributions recorded yet'}
          description={
            tab === 'to_record'
              ? 'After you verify a pickup with the donor code or QR token, the donation appears here so you can record how the food was handed out.'
              : 'Completed distributions are kept here with notes and the number of people served.'
          }
          action={<Button href="/welfare/pickups" variant="outline">Open pickup management</Button>}
        />
      ) : (
        <div className="space-y-4">
          {items.map((r) => {
            const d = r.donation;
            return (
              <article key={r._id} className="card p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <span className="relative hidden h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-emerald-50 sm:block">
                    <FoodImage src={d?.imageUrl || categoryImage(d?.category)} alt={d?.title || 'Donation'} sizes="64px" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-[17px] font-bold text-ink">{d?.title || 'Donation'}</h3>
                        <p className="mt-0.5 text-xs text-muted">
                          {d ? `${formatQuantity(d.quantity, unitLabel(d.quantityUnit))} · ${d.pickupArea}, Karachi` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="mint">{r.organization?.orgName}</Badge>
                        <StatusBadge status={r.status} />
                      </div>
                    </div>

                    <div className="mt-3 grid gap-2 text-[13px] text-muted sm:grid-cols-3">
                      <p>Requested: <span className="font-semibold text-ink">{formatQuantity(r.requestedQuantity, unitLabel(d?.quantityUnit || ''))}</span></p>
                      <p>Pickup verified: <span className="font-semibold text-ink">{r.pickedUpAt ? formatShortDateTime(r.pickedUpAt) : '—'}</span></p>
                      <p>Completed: <span className="font-semibold text-ink">{r.completedAt ? formatDateTime(r.completedAt) : 'Not yet'}</span></p>
                    </div>

                    {r.status === 'completed' ? (
                      <div className="mt-3 rounded-xl border border-emerald-100 bg-mint/50 px-3.5 py-3 text-[13px] leading-relaxed text-forest">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Distribution recorded
                          {r.distributedCount != null ? (
                            <span className="ml-1 inline-flex items-center gap-1 font-normal">
                              · <Users className="h-3.5 w-3.5" aria-hidden="true" /> {r.distributedCount} people served
                            </span>
                          ) : null}
                        </p>
                        {r.distributionNotes ? <p className="mt-1.5 text-forest/85">{r.distributionNotes}</p> : null}
                      </div>
                    ) : (
                      <div className="mt-4">
                        <Button size="sm" onClick={() => openDialog(r)}>
                          <PackageCheck className="h-4 w-4" aria-hidden="true" />
                          Record distribution
                        </Button>
                        <p className="mt-2 text-xs leading-relaxed text-muted">
                          Verify the pickup first. If you have not verified it yet,{' '}
                          <a href="/welfare/verify" className="font-semibold text-emerald hover:underline">enter the donor code here</a>.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={!!target}
        onClose={() => (!submitting ? setTarget(null) : null)}
        title="Record distribution"
        description={target ? `How was "${target.donation?.title}" handed out? This completes the donation.` : ''}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={submitting}>Cancel</Button>
            <Button onClick={submitDistribution} loading={submitting}>Complete donation</Button>
          </>
        }
      >
        {dialogError ? (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{dialogError}</p>
          </div>
        ) : null}
        <div className="space-y-4">
          <div>
            <label htmlFor="dist-count" className="field-label">People served <span className="font-normal text-muted">(optional)</span></label>
            <input
              id="dist-count"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="field-input num"
              placeholder="e.g. 85"
            />
            <p className="field-hint">An estimate is fine. It helps report the real reach of the platform.</p>
          </div>
          <div>
            <label htmlFor="dist-notes" className="field-label">Distribution notes <span className="font-normal text-muted">(optional)</span></label>
            <textarea
              id="dist-notes"
              rows={3}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="field-input resize-none"
              placeholder="Where and how the food was shared, e.g. served at the community kitchen on Friday evening."
            />
          </div>
          <p className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[12px] leading-relaxed text-muted">
            This action is final. The donation moves to Completed and the donor is notified.
          </p>
        </div>
      </Modal>
    </div>
  );
}
