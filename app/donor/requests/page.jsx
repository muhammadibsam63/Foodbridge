'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  faArrowRight,
  faBoxOpen,
  faCheck,
  faHandHoldingHeart,
  faInbox,
  faLocationDot,
  faPhone,
  faTruckFast,
  faUsers,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryImage, unitLabel } from '@/lib/constants';
import { formatQuantity, initials, relativeTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, FormAlert } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FoodImage from '@/components/ui/FoodImage';
import Modal from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/primitives';
import { TableSkeleton } from '@/components/ui/Skeleton';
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
  const pendingCount = tab === 'pending' ? requests.length : null;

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
      toast.error(dialog.action === 'approve' ? 'Could not accept request' : 'Could not reject request', err.message);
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

      <Tabs
        tabs={TABS.map((t) => (t.value === 'pending' && pendingCount ? { ...t, count: pendingCount } : t))}
        value={tab}
        onChange={setTab}
        className="mb-5 w-full sm:w-fit"
      />

      {loading ? (
        <TableSkeleton rows={4} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={faInbox}
          title={tab === 'pending' ? 'No pending requests' : tab === 'approved' ? 'No accepted requests yet' : 'No requests here'}
          description={
            tab === 'pending'
              ? 'When a verified organization requests one of your live donations, it appears here with its collection plan.'
              : 'Requests move between tabs as you accept or reject them.'
          }
          action={
            <Button href="/donor/donations" variant="outline">
              View my donations
            </Button>
          }
        />
      ) : (
        <Stagger depKey={tab} className="space-y-4">
          {requests.map((r) => (
            <article
              key={r._id}
              className={cn(
                'card overflow-hidden transition hover:shadow-lift',
                r.status === 'pending' && 'border-l-4 border-l-warn'
              )}
            >
              <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-forest to-emerald font-display text-sm font-extrabold text-white shadow-soft">
                    {initials(r.organization?.orgName || 'Org') || <Icon icon={faHandHoldingHeart} className="h-5 w-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[16px] font-bold text-ink">{r.organization?.orgName || 'Organization'}</h3>
                      <Badge tone="slate">
                        <Icon icon={faLocationDot} className="h-3 w-3" />
                        {r.organization?.area || 'Karachi'}
                      </Badge>
                      <StatusBadge status={r.status} />
                    </div>
                    {r.organization?.capacityPerDay ? (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <Icon icon={faUsers} className="h-3.5 w-3.5 text-emerald" />
                        Daily capacity: <span className="num font-semibold text-ink">{r.organization.capacityPerDay}</span> meals
                      </p>
                    ) : null}

                    {r.donation ? (
                      <Link
                        href={`/donor/donations/${r.donation._id}`}
                        className="group mt-3 flex min-h-11 items-center gap-3 rounded-2xl border border-line bg-soft/60 p-2.5 pr-4 transition hover:border-emerald/40 hover:bg-mint/40"
                      >
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
                          <FoodImage src={r.donation.imageUrl || categoryImage(r.donation.category)} alt={r.donation.title} sizes="40px" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink group-hover:text-softemerald">{r.donation.title}</span>
                          <span className="block text-xs text-muted">
                            {formatQuantity(r.donation.quantity, unitLabel(r.donation.quantityUnit))} listed
                          </span>
                        </span>
                        <Icon icon={faArrowRight} className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-emerald" />
                      </Link>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-mint px-3 py-1.5 font-semibold text-softemerald">
                        <Icon icon={faBoxOpen} className="h-3.5 w-3.5" />
                        Wants {formatQuantity(r.requestedQuantity, unitLabel(r.donation?.quantityUnit || ''))}
                      </span>
                      {r.vehicleType ? (
                        <span className="chip !py-1.5">
                          <Icon icon={faTruckFast} className="h-3.5 w-3.5 text-emerald" /> {r.vehicleType}
                        </span>
                      ) : null}
                      <span className="text-xs text-muted">Sent {relativeTime(r.createdAt)}</span>
                    </div>

                    {r.collectionNotes ? (
                      <p className="mt-3 rounded-2xl border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-ink/80">
                        <span className="font-semibold text-ink">Collection plan: </span>
                        {r.collectionNotes}
                      </p>
                    ) : null}

                    <p className="mt-3 text-xs leading-relaxed text-muted">
                      Pickup contact: <span className="font-semibold text-ink">{r.pickupContactName}</span>
                      {r.pickupContactPhone ? (
                        <span className="inline-flex items-center gap-1 font-medium text-ink">
                          {' · '}
                          <Icon icon={faPhone} className="h-3 w-3 text-emerald" /> {r.pickupContactPhone}
                        </span>
                      ) : (
                        <span> · Phone number is shared after you accept</span>
                      )}
                    </p>

                    {r.donorResponseNote ? (
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">
                        <span className="font-semibold text-ink">Note on record: </span>
                        {r.donorResponseNote}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-stretch gap-2 lg:w-44 lg:items-end">
                  {r.status === 'pending' ? (
                    <>
                      <Button className="min-h-11 w-full lg:w-auto" onClick={() => openDialog(r, 'approve')}>
                        <Icon icon={faCheck} className="h-4 w-4" />
                        Accept request
                      </Button>
                      <Button variant="outline" className="min-h-11 w-full hover:!border-danger/50 hover:!text-danger lg:w-auto" onClick={() => openDialog(r, 'reject')}>
                        <Icon icon={faXmark} className="h-4 w-4" />
                        Reject
                      </Button>
                    </>
                  ) : null}
                  {r.status === 'approved' ? (
                    <Button href="/donor/pickups" variant="outline" className="min-h-11 w-full lg:w-auto">
                      Manage pickup
                      <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </Stagger>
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
            <Button variant="outline" className="min-h-11" onClick={() => setDialog(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              variant={dialog?.action === 'approve' ? 'primary' : 'danger'}
              className="min-h-11"
              onClick={submitDialog}
              loading={submitting}
            >
              {submitting
                ? dialog?.action === 'approve'
                  ? 'Accepting…'
                  : 'Rejecting…'
                : dialog?.action === 'approve'
                  ? 'Accept request'
                  : 'Reject request'}
            </Button>
          </>
        }
      >
        <FormAlert message={dialogError} className="mb-4" />
        <Textarea
          id="respond-note"
          label={`Note to the organization (${dialog?.action === 'approve' ? 'optional' : 'optional, but helpful'})`}
          rows={3}
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="resize-none"
          placeholder={
            dialog?.action === 'approve'
              ? 'e.g. Please collect between 6 and 7 PM from the back gate.'
              : 'e.g. The quantity you asked for is more than we can pack.'
          }
          hint={`${note.length} / 300 characters`}
        />
        {dialog?.action === 'approve' ? (
          <p className="mt-3 rounded-2xl border border-emerald-100 bg-mint/60 px-4 py-3 text-[13px] leading-relaxed text-softemerald">
            Next step: open{' '}
            <Link href="/donor/pickups" className="font-semibold underline underline-offset-2">
              Pickup Status
            </Link>{' '}
            to mark it ready and share the one-time pickup code. The organization sees your exact address in Accepted
            Donations after you accept.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
