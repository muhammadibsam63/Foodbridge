'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  faCircleCheck,
  faCircleXmark,
  faEye,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { categoryLabel } from '@/lib/constants';
import { formatDate, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import Tabs from '@/components/ui/Tabs';
import { CardsSkeleton } from '@/components/ui/Skeleton';
import { SearchBar, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { DialogError, ErrorCard, ORG_STATUS_TONES, OrgDetails } from '../_shared';

const STATUS_TABS = [
  { value: 'pending', label: 'Pending review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const EMPTY_COPY = {
  pending: {
    title: 'No applications waiting for review',
    description: 'New welfare organization applications appear here. Applicants are notified when you approve or reject them.',
  },
  approved: {
    title: 'No approved organizations yet',
    description: 'Approved organizations are listed here with their registration details.',
  },
  rejected: {
    title: 'No rejected applications',
    description: 'Rejected applications stay here so you can check what was decided.',
  },
};

export default function AdminVerificationsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [page, setPage] = useState(1);
  const [counts, setCounts] = useState({});
  const { data, loading, error, reload } = useFetch(
    `/api/admin/organizations?status=${tab}&limit=10&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`
  );

  const [detail, setDetail] = useState(null);
  const [review, setReview] = useState(null); // { org, action }
  const [note, setNote] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [working, setWorking] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const organizations = data?.organizations || [];
  const pagination = data?.pagination;

  useEffect(() => { setPage(1); }, [q, tab]);

  const loadCounts = useCallback(async () => {
    try {
      const results = await Promise.all(
        STATUS_TABS.map((t) => apiFetch(`/api/admin/organizations?status=${t.value}&limit=1&page=1`))
      );
      setCounts(Object.fromEntries(STATUS_TABS.map((t, i) => [t.value, results[i]?.pagination?.total ?? 0])));
    } catch {
      /* tab counts are non-critical */
    }
  }, []);

  useEffect(() => { loadCounts(); }, [loadCounts]);

  function openReview(org, action) {
    setReview({ org, action });
    setNote('');
    setDialogError('');
    setDetail(null);
  }

  function requestConfirm() {
    setDialogError('');
    if (review?.action === 'reject' && note.trim().length < 5) {
      setDialogError('Explain why the application was rejected (at least 5 characters). The organization receives this note.');
      return;
    }
    setConfirming(true);
  }

  async function submitReview() {
    if (!review) return;
    setWorking(true);
    setDialogError('');
    try {
      const res = await apiFetch(`/api/admin/organizations/${review.org._id}/review`, {
        method: 'POST',
        body: { action: review.action, note: note.trim() },
      });
      toast.success(review.action === 'approve' ? 'Organization approved' : 'Application rejected', res.message);
      setConfirming(false);
      setReview(null);
      setNote('');
      reload({ silent: true });
      loadCounts();
    } catch (err) {
      setConfirming(false);
      setDialogError(err.fields?.note || err.message);
      toast.error(review.action === 'approve' ? 'Could not approve organization' : 'Could not reject application', err.fields?.note || err.message);
    } finally {
      setWorking(false);
    }
  }

  const tabs = STATUS_TABS.map((t) => ({ ...t, count: counts[t.value] }));

  return (
    <div>
      <PageHeader
        eyebrow="Verification"
        title="Organization verification"
        description="Review welfare organization applications. Only approved organizations can request food and verify pickups. Both decisions notify the organization."
      >
        {counts.pending > 0 ? <Badge tone="amber" className="px-3 py-1 text-[13px]">{counts.pending} waiting for review</Badge> : null}
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs tabs={tabs} value={tab} onChange={(value) => { setTab(value); setReview(null); setDetail(null); }} className="w-full lg:w-fit" />
        <SearchBar value={search} onChange={setSearch} placeholder="Search name, registration no., area…" label="Search applications" className="w-full lg:max-w-sm" />
      </div>

      {loading ? (
        <CardsSkeleton count={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : organizations.length === 0 ? (
        <EmptyState
          icon={faShieldHalved}
          title={q ? 'No applications match your search' : EMPTY_COPY[tab].title}
          description={q ? 'Try a different organization name, registration number or area.' : EMPTY_COPY[tab].description}
          action={q ? <Button variant="outline" onClick={() => setSearch('')}>Clear search</Button> : null}
        />
      ) : (
        <>
          <div className="space-y-4">
            {organizations.map((org) => (
              <article key={org._id} className="card card-hover p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[18px] font-bold text-ink">{org.orgName}</h3>
                      <Badge tone={ORG_STATUS_TONES[org.verificationStatus] || 'slate'}>{org.verificationStatus}</Badge>
                      {org.accountStatus === 'suspended' ? <Badge tone="red">Account suspended</Badge> : null}
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {org.area}, Karachi · Reg. {org.regNumber} · Submitted {formatDate(org.submittedAt || org.createdAt)} ({relativeTime(org.submittedAt || org.createdAt)})
                    </p>
                    <p className="mt-1.5 text-[13px] text-ink/85">
                      {org.contactPerson} · {org.phone} · <span className="num">{org.capacityPerDay}</span> meals/day
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {(org.foodTypes || []).map((type) => (
                        <Badge key={type} tone="slate">{categoryLabel(type)}</Badge>
                      ))}
                      {org.documents?.length ? (
                        <Badge tone="mint">{org.documents.length} document{org.documents.length === 1 ? '' : 's'} attached</Badge>
                      ) : (
                        <Badge tone="amber">No documents attached</Badge>
                      )}
                    </div>
                    {org.verificationNote ? (
                      <p className="mt-3 rounded-xl border border-line bg-soft/60 px-3.5 py-2.5 text-[13px] leading-relaxed text-muted">
                        <span className="font-semibold text-ink">Review note: </span>{org.verificationNote}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
                    {org.verificationStatus === 'pending' ? (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => openReview(org, 'approve')}>
                          <Icon icon={faCircleCheck} className="h-4 w-4" /> Approve
                        </Button>
                        <Button size="sm" variant="dangerSoft" onClick={() => openReview(org, 'reject')}>
                          <Icon icon={faCircleXmark} className="h-4 w-4" /> Reject
                        </Button>
                      </div>
                    ) : (
                      <div className="text-right text-xs text-muted">
                        {org.reviewedAt ? <p>Reviewed {formatDate(org.reviewedAt)}</p> : null}
                        <p className="num mt-0.5">{org.completedPickups ?? 0} completed pickups</p>
                      </div>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setDetail(org)}>
                      <Icon icon={faEye} className="h-3.5 w-3.5" /> View full application
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} {tab} application{pagination.total === 1 ? '' : 's'}{q ? ' match your search' : ''}</p> : null}
          </div>
        </>
      )}

      {/* Full application detail */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.orgName || 'Organization'}
        description={detail ? `${detail.area}, Karachi · Submitted ${formatDate(detail.submittedAt || detail.createdAt)}` : ''}
        size="lg"
        footer={
          detail ? (
            <>
              <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
              {detail.verificationStatus === 'pending' ? (
                <>
                  <Button variant="dangerSoft" onClick={() => openReview(detail, 'reject')}>
                    <Icon icon={faCircleXmark} className="h-4 w-4" /> Reject
                  </Button>
                  <Button onClick={() => openReview(detail, 'approve')}>
                    <Icon icon={faCircleCheck} className="h-4 w-4" /> Approve
                  </Button>
                </>
              ) : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={ORG_STATUS_TONES[detail.verificationStatus] || 'slate'}>{detail.verificationStatus}</Badge>
              {detail.accountStatus === 'suspended' ? <Badge tone="red">Account suspended</Badge> : null}
              <span className="text-xs text-muted">
                Submitted {relativeTime(detail.submittedAt || detail.createdAt)}
                {detail.reviewedAt ? ` · Reviewed ${formatDate(detail.reviewedAt)}` : ''}
              </span>
            </div>
            {detail.verificationNote ? (
              <p className="rounded-xl border border-line bg-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-ink/80">
                <span className="font-semibold text-ink">Review note: </span>{detail.verificationNote}
              </p>
            ) : null}
            <OrgDetails org={detail} />
          </div>
        ) : null}
      </Modal>

      {/* Review: details + note, then a final confirm dialog */}
      <Modal
        open={!!review}
        onClose={() => (!working ? setReview(null) : null)}
        title={review ? `${review.action === 'approve' ? 'Approve' : 'Reject'} ${review.org.orgName}?` : ''}
        description={
          review?.action === 'approve'
            ? 'The organization will be able to browse and request donations, and verify pickups. It is notified immediately.'
            : 'The organization keeps its account and can update its profile and resubmit for review. Tell them what to fix.'
        }
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setReview(null)} disabled={working}>Cancel</Button>
            <Button variant={review?.action === 'reject' ? 'danger' : 'primary'} onClick={requestConfirm} disabled={working}>
              <Icon icon={review?.action === 'reject' ? faCircleXmark : faCircleCheck} className="h-4 w-4" />
              {review?.action === 'reject' ? 'Review rejection' : 'Review approval'}
            </Button>
          </>
        }
      >
        {review ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-line bg-graphite p-4">
              <OrgDetails org={review.org} />
            </div>
            <DialogError message={dialogError} />
            <Textarea
              id="review-note"
              label={review.action === 'reject' ? 'Reason for rejection *' : 'Note to the organization (optional)'}
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                review.action === 'reject'
                  ? 'e.g. Registration number could not be verified. Add a link to your registration certificate and resubmit.'
                  : 'e.g. Verified over the phone with your office. Welcome to FoodBridge.'
              }
              hint="The organization sees this note in its notification and on its profile page."
            />
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirming && !!review}
        onClose={() => { if (!working) setConfirming(false); }}
        onConfirm={submitReview}
        title={review ? `${review.action === 'approve' ? 'Approve' : 'Reject'} ${review.org.orgName}?` : ''}
        description={
          review?.action === 'approve'
            ? `This approves the organization right away${note.trim() ? ' and sends your note' : ''}. The decision is recorded in the activity log.`
            : `This rejects the application and sends your reason to the organization. The decision is recorded in the activity log.`
        }
        confirmLabel={review?.action === 'reject' ? 'Reject application' : 'Approve organization'}
        tone={review?.action === 'reject' ? 'danger' : 'primary'}
        loading={working}
      />
    </div>
  );
}
