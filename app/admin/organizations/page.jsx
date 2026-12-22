'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, FileText, Globe, Mail, MapPin, Phone, Search, ShieldCheck, Truck, User } from 'lucide-react';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { categoryLabel } from '@/lib/constants';
import { formatDate, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';

const STATUS_TONES = { approved: 'green', pending: 'amber', rejected: 'red' };

export default function AdminOrganizationsPage() {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const { data, loading, error, reload } = useFetch(
    `/api/admin/organizations?limit=10&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}${status ? `&status=${status}` : ''}`
  );

  useEffect(() => {
    setPage(1);
  }, [q, status]);

  const organizations = data?.organizations || [];
  const pagination = data?.pagination;

  return (
    <div>
      <PageHeader
        eyebrow="Welfare organizations"
        title="Welfare organization management"
        description="Every registered welfare organization, its verification status, capacity and completed pickups."
      >
        <Button href="/admin/verifications" variant="outline">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Verification queue
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, registration no., area…" className="field-input pl-9" aria-label="Search organizations" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="field-input sm:w-48" aria-label="Filter by verification status">
          <option value="">All verification statuses</option>
          <option value="pending">Pending review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : organizations.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={q || status ? 'No organizations match your search' : 'No welfare organizations yet'}
          description={q || status ? 'Try a different search or verification status.' : 'Welfare organizations appear here after registration.'}
          action={q || status ? <Button variant="outline" onClick={() => { setSearch(''); setStatus(''); }}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[940px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/70 text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">Organization</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Area</th>
                    <th className="px-4 py-3 font-semibold">Capacity</th>
                    <th className="px-4 py-3 font-semibold">Activity</th>
                    <th className="px-4 py-3 font-semibold">Verification</th>
                    <th className="px-5 py-3 text-right font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {organizations.map((org) => (
                    <tr key={org._id} className="align-top transition hover:bg-canvas/50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">{org.orgName}</p>
                        <p className="mt-0.5 text-xs text-muted">Reg. {org.regNumber}</p>
                        <p className="mt-0.5 break-all text-xs text-muted">{org.accountEmail}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-ink/85">
                        <p className="font-medium">{org.contactPerson}</p>
                        <p className="mt-0.5 text-xs text-muted">{org.phone}</p>
                        {org.accountStatus === 'suspended' ? <Badge tone="red" className="mt-1.5">Account suspended</Badge> : null}
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-ink/85">{org.area}</td>
                      <td className="px-4 py-3.5 text-[13px] text-ink/85">
                        <p className="num font-semibold">{org.capacityPerDay}</p>
                        <p className="text-xs text-muted">meals/day</p>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-ink/85">
                        <p className="num font-semibold">{org.completedPickups ?? 0} completed pickups</p>
                        <p className="text-xs text-muted">{org.activePickupCodes ?? 0} active pickup codes</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={STATUS_TONES[org.verificationStatus] || 'slate'}>{org.verificationStatus}</Badge>
                        <p className="mt-1.5 text-[11px] text-muted">Submitted {formatDate(org.submittedAt || org.createdAt)}</p>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button size="sm" variant="outline" onClick={() => setDetail(org)}>View</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} organization{pagination.total === 1 ? '' : 's'} in total</p> : null}
          </div>
        </>
      )}

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.orgName || 'Organization'} description={detail ? `${detail.area}, Karachi · Joined ${formatDate(detail.createdAt)}` : ''} size="lg">
        {detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONES[detail.verificationStatus] || 'slate'}>{detail.verificationStatus}</Badge>
              {detail.accountStatus === 'suspended' ? <Badge tone="red">Account suspended</Badge> : null}
              <span className="text-xs text-muted">Submitted {relativeTime(detail.submittedAt || detail.createdAt)}{detail.reviewedAt ? ` · Reviewed ${formatDate(detail.reviewedAt)}` : ''}</span>
            </div>

            {detail.verificationNote ? (
              <p className="rounded-xl border border-line bg-canvas px-3.5 py-3 text-[13px] leading-relaxed text-ink/80">
                <span className="font-semibold text-ink">Verification note: </span>{detail.verificationNote}
              </p>
            ) : null}

            <div className="grid gap-3 text-[13px] sm:grid-cols-2">
              <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><User className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Contact person</span>{detail.contactPerson}</span></p>
              <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Phone</span>{detail.phone}</span></p>
              <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span className="min-w-0 break-all"><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Account email</span>{detail.accountEmail}</span></p>
              <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Address</span>{detail.address}, {detail.area}</span></p>
              <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Transport</span>{detail.vehicleType || 'Not specified'} · {detail.capacityPerDay} meals/day</span></p>
              <p className="flex items-start gap-2 rounded-xl border border-line bg-canvas p-3"><FileText className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /><span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Registration</span>{detail.regNumber}</span></p>
            </div>

            {detail.website ? (
              <a href={detail.website} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1.5 text-sm">
                <Globe className="h-4 w-4" aria-hidden="true" /> {detail.website}
              </a>
            ) : null}

            <div>
              <h3 className="text-sm font-bold text-ink">About</h3>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{detail.description}</p>
            </div>

            <div>
              <h3 className="text-sm font-bold text-ink">Food types handled</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detail.foodTypes.map((type) => (
                  <Badge key={type} tone="mint">{categoryLabel(type)}</Badge>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-ink">Supporting documents</h3>
              {detail.documents?.length ? (
                <ul className="mt-2 space-y-2">
                  {detail.documents.map((doc, index) => (
                    <li key={index} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[13px]">
                      <span className="font-medium text-ink">{doc.name || `Document ${index + 1}`}</span>
                      <a href={doc.url} target="_blank" rel="noopener noreferrer" className="link break-all">Open link</a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 rounded-xl border border-dashed border-line bg-canvas px-3.5 py-3 text-[13px] text-muted">No document links were submitted.</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-xs text-muted">Completed pickups: <span className="font-semibold text-ink">{detail.completedPickups ?? 0}</span></p>
              {detail.verificationStatus === 'pending' ? (
                <Link href="/admin/verifications" className="btn btn-primary h-9 px-3.5 text-[13px]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Review in verification queue
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
