'use client';

import { useEffect, useState } from 'react';
import { Activity, Inbox, Mail, Search } from 'lucide-react';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { formatDateTime, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';

export default function AdminActivityPage() {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(`/api/admin/activity?limit=20&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`);

  useEffect(() => {
    setPage(1);
  }, [q]);

  const logs = data?.logs || [];
  const messages = data?.contactMessages || [];
  const pagination = data?.pagination;

  return (
    <div>
      <PageHeader
        eyebrow="Audit trail"
        title="Activity logs"
        description="Every important action on FoodBridge: registrations, donations, requests, pickups, admin decisions, exports and settings changes. Newest first."
      />

      {page === 1 && messages.length > 0 ? (
        <section className="card mb-6 overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Inbox className="h-[18px] w-[18px] text-emerald" aria-hidden="true" />
              Contact messages
            </h2>
            <Badge tone="mint">{messages.length} latest</Badge>
          </div>
          <ul className="divide-y divide-line">
            {messages.map((msg) => (
              <li key={msg._id} className="px-5 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="text-sm font-semibold text-ink">{msg.subject}</p>
                  <p className="text-[11px] text-muted" title={formatDateTime(msg.createdAt)}>{relativeTime(msg.createdAt)}</p>
                </div>
                <p className="mt-0.5 text-xs text-muted">{msg.name} · <a href={`mailto:${msg.email}`} className="link">{msg.email}</a></p>
                <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-ink/85">{msg.message}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mb-5 relative sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search actor, action or description…" className="field-input pl-9" aria-label="Search activity logs" />
      </div>

      {loading ? (
        <TableSkeleton rows={8} />
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>Try again</Button>
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={Activity}
          title={q ? 'No activity matches your search' : 'No activity recorded yet'}
          description={q ? 'Try a different name, action code or description.' : 'Actions taken across the platform are recorded here automatically.'}
          action={q ? <Button variant="outline" onClick={() => setSearch('')}>Clear search</Button> : null}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/70 text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">When</th>
                    <th className="px-4 py-3 font-semibold">Actor</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Description</th>
                    <th className="px-5 py-3 font-semibold">Entity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {logs.map((log) => (
                    <tr key={log._id} className="align-top transition hover:bg-canvas/50">
                      <td className="whitespace-nowrap px-5 py-3.5 text-[13px] text-muted">
                        <p className="font-medium text-ink">{relativeTime(log.createdAt)}</p>
                        <p className="mt-0.5 text-[11px]" title={formatDateTime(log.createdAt)}>{formatDateTime(log.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[13px]">
                        <p className="font-medium text-ink">{log.actorName || 'System'}</p>
                        <p className="mt-0.5 text-xs uppercase tracking-wide text-muted">{log.actorRole || 'system'}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <code className="whitespace-nowrap rounded-md bg-canvas px-2 py-1 font-mono text-[11px] font-semibold text-forest">{log.action}</code>
                      </td>
                      <td className="max-w-[380px] px-4 py-3.5 text-[13px] leading-relaxed text-ink/85">{log.description}</td>
                      <td className="px-5 py-3.5 text-xs text-muted">
                        {log.entityType ? (
                          <>
                            <p className="font-semibold text-ink">{log.entityType}</p>
                            {log.entityId ? <p className="mt-0.5 break-all font-mono text-[10px]">{String(log.entityId).slice(0, 24)}</p> : null}
                          </>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} log {pagination.total === 1 ? 'entry' : 'entries'}</p> : null}
          </div>
        </>
      )}
    </div>
  );
}
