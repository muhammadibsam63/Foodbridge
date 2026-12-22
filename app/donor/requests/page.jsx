'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Check, HeartHandshake, Inbox, Phone, Truck, X } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { unitLabel } from '@/lib/constants';
import { formatQuantity, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

const TABS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

export default function IncomingRequestsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const { data, loading, error, reload } = useFetch(`/api/requests?limit=40${tab === 'all' ? '' : `&status=${tab}`}`);
  const [dialog, setDialog] = useState(null);
  const [note, setNote] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const requests = data?.requests || [];

  function openDialog(request, action) {
    setDialog({ request, action });
    setNote('');
    setDialogError('');
  }

  async function submitDialog() {
    if (!dialog) return;
    setSubmitting(true);
    setDialogError('');
    try {
      const res = await apiFetch(`/api/requests/${dialog.request._id}/respond`, {
        method: 'POST',
        body: { action: dialog.action === 'approve' ? 'approve' : 'reject', note },
      });
      toast.success(dialog.action === 'approve' ? 'Request accepted' : 'Request rejected', res.message);
      setDialog(null);
      reload();
    } catch (err) {
      setDialogError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Incoming requests"
        title="Incoming requests"
        description="Welfare organizations asking for your food. Accepting one request closes the others for that donation."
      />

      <Tabs tabs={TABS} value={tab} onChange={setTab} className="mb-5 w-full sm:w-fit" />

      {loading ? (
        <PageLoader label="Loading requests…" />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={tab === 'pending' ? 'No pending requests' : tab === 'approved' ? 'No accepted requests yet' : 'No requests here'}
          description={
            tab === 'pending'
              ? 'When a verified organization requests one of your live donations, it appears here with its collection plan.'
              : 'Requests move between tabs as you accept or reject them.'
          }
          action={<Button href="/donor/donations" variant="outline">View my donations</Button>}
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <article key={r._id} className="card p-5 sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mint text-forest">
                    <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[16px] font-bold text-ink">{r.organization?.orgName || 'Organization'}</h3>
                      <Badge tone="slate">{r.organization?.area || 'Karachi'}</Badge>
                    </div>
                    {r.organization?.capacityPerDay ? (
                      <p className="mt-0.5 text-xs text-muted">Daily capacity: {r.organization.capacityPerDay} meals</p>
                    ) : null}

                    {r.donation ? (
                      <Link href={`/donor/donations/${r.donation._id}`} className="mt-2.5 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg text-sm font-semibold text-forest hover:text-emerald">
                        <span className="text-muted">For:</span>
                        {r.donation.title}
                        <span className="font-normal text-muted">
                          · {formatQuantity(r.donation.quantity, unitLabel(r.donation.quantityUnit))} listed
                        </span>
                      </Link>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-forest">
                        Wants {formatQuantity(r.requestedQuantity, unitLabel(r.donation?.quantityUnit || ''))}
                      </span>
                      {r.vehicleType ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-canvas px-2.5 py-1 text-xs text-muted">
                          <Truck className="h-3.5 w-3.5" aria-hidden="true" /> {r.vehicleType}
                        </span>
                      ) : null}
                      <span className="text-xs text-muted">Sent {relativeTime(r.createdAt)}</span>
                    </div>

                    {r.collectionNotes ? (
                      <p className="mt-3 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px] leading-relaxed text-ink/80">
                        <span className="font-semibold text-ink">Collection plan: </span>
                        {r.collectionNotes}
                      </p>
                    ) : null}

                    <p className="mt-3 text-xs text-muted">
                      Pickup contact: <span className="font-medium text-ink">{r.pickupContactName}</span>
                      {r.pickupContactPhone ? (
                        <>
                          {' · '}
                          <span className="inline-flex items-center gap-1 font-medium text-ink"><Phone className="h-3 w-3" aria-hidden="true" /> {r.pickupContactPhone}</span>
                        </>
                      ) : (
                        <span className="text-muted"> · Phone number is shared after you accept</span>
                      )}
                    </p>

                    {r.donorResponseNote ? (
                      <p className="mt-2 text-[13px] text-muted"><span className="font-semibold text-ink">Note on record: </span>{r.donorResponseNote}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-stretch gap-2 lg:items-end">
                  <StatusBadge status={r.status} className="self-start lg:self-end" />
                  {r.status === 'pending' ? (
                    <div className="mt-1 flex flex-wrap gap-2 lg:justify-end">
                      <Button size="sm" onClick={() => openDialog(r, 'approve')}>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Accept request
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openDialog(r, 'reject')}>
                        <X className="h-4 w-4" aria-hidden="true" />
                        Reject
                      </Button>
                    </div>
                  ) : null}
                  {r.status === 'approved' ? (
                    <Button href="/donor/pickups" size="sm" variant="outline" className="mt-1">Manage pickup</Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={!!dialog}
        onClose={() => (!submitting ? setDialog(null) : null)}
        title={dialog?.action === 'approve' ? 'Accept this request?' : 'Reject this request?'}
        description={
          dialog?.action === 'approve'
            ? `You are accepting ${dialog?.request?.organization?.orgName}'s request for "${dialog?.request?.donation?.title}". All other pending requests for this donation will close automatically.`
            : `Tell ${dialog?.request?.organization?.orgName || 'the organization'} why the request was not accepted. A short note helps them improve.`
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDialog(null)} disabled={submitting}>Cancel</Button>
            <Button variant={dialog?.action === 'approve' ? 'primary' : 'danger'} onClick={submitDialog} loading={submitting}>
              {dialog?.action === 'approve' ? 'Accept request' : 'Reject request'}
            </Button>
          </>
        }
      >
        {dialogError ? (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{dialogError}</p>
          </div>
        ) : null}
        <label htmlFor="respond-note" className="field-label">
          Note to the organization <span className="font-normal text-muted">({dialog?.action === 'approve' ? 'optional' : 'optional, but helpful'})</span>
        </label>
        <textarea
          id="respond-note"
          rows={3}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="field-input resize-none"
          placeholder={dialog?.action === 'approve' ? 'e.g. Please collect between 6 and 7 PM from the back gate.' : 'e.g. The quantity you asked for is more than we can pack.'}
        />
        {dialog?.action === 'approve' ? (
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            Next step: open <Link href="/donor/pickups" className="link">Pickup Status</Link> to mark it ready and share the
            one-time pickup code. The organization sees your exact address in Accepted Donations after you accept.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
