'use client';

import { useEffect, useState } from 'react';
import { faClockRotateLeft, faEnvelope, faInbox } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useDebouncedValue, useFetch } from '@/hooks/useFetch';
import { formatDateTime, relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { FilterBar, SearchBar } from '@/components/ui/primitives';
import { ErrorCard } from '../_shared';

const ROLE_TONES = { admin: 'dark', donor: 'mint', welfare: 'green', system: 'slate' };

export default function AdminActivityPage() {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 350);
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(`/api/admin/activity?limit=20&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`);

  useEffect(() => { setPage(1); }, [q]);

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
          <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-4">
            <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink">
              <span className="icon-tile !h-9 !w-9 !rounded-xl"><Icon icon={faInbox} className="h-4 w-4" /></span>
              Contact messages
            </h2>
            <Badge tone="mint">{messages.length} latest</Badge>
          </div>
          <ul className="divide-y divide-line">
            {messages.map((msg) => (
              <li key={msg._id} className="px-5 py-4 transition hover:bg-soft/50">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="text-sm font-semibold text-ink">{msg.subject}</p>
                  <p className="text-[11px] text-muted" title={formatDateTime(msg.createdAt)}>{relativeTime(msg.createdAt)}</p>
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  {msg.name}
                  <span aria-hidden="true">·</span>
                  <a href={`mailto:${msg.email}`} className="link inline-flex items-center gap-1">
                    <Icon icon={faEnvelope} className="h-3 w-3" /> {msg.email}
                  </a>
                </p>
                <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-ink/85">{msg.message}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <FilterBar className="mb-5">
        <SearchBar value={search} onChange={setSearch} placeholder="Search actor, action or description…" label="Search activity logs" className="w-full sm:max-w-sm sm:flex-1" />
        {q ? <Button variant="ghost" onClick={() => setSearch('')}>Clear search</Button> : null}
      </FilterBar>

      {loading ? (
        <TableSkeleton rows={8} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={faClockRotateLeft}
          title={q ? 'No activity matches your search' : 'No activity recorded yet'}
          description={q ? 'Try a different name, action code or description.' : 'Actions taken across the platform are recorded here automatically.'}
          action={q ? <Button variant="outline" onClick={() => setSearch('')}>Clear search</Button> : null}
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="w-full min-w-[920px] border-collapse">
              <thead>
                <tr className="border-b border-line bg-soft/70">
                  <th className="table-th">When</th>
                  <th className="table-th">Actor</th>
                  <th className="table-th">Action</th>
                  <th className="table-th">Description</th>
                  <th className="table-th">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log._id} className="align-top transition hover:bg-soft/50">
                    <td className="table-td whitespace-nowrap text-[13px] text-muted">
                      <p className="font-medium text-ink">{relativeTime(log.createdAt)}</p>
                      <p className="mt-0.5 text-[11px]" title={formatDateTime(log.createdAt)}>{formatDateTime(log.createdAt)}</p>
                    </td>
                    <td className="table-td text-[13px]">
                      <p className="font-medium text-ink">{log.actorName || 'System'}</p>
                      <Badge tone={ROLE_TONES[log.actorRole] || 'slate'} className="mt-1 uppercase">{log.actorRole || 'system'}</Badge>
                    </td>
                    <td className="table-td">
                      <code className="whitespace-nowrap rounded-md bg-mint px-2 py-1 font-mono text-[11px] font-semibold text-softemerald">{log.action}</code>
                    </td>
                    <td className="table-td max-w-[380px] text-[13px] leading-relaxed text-ink/85">{log.description}</td>
                    <td className="table-td text-xs text-muted">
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
          <div className="mt-5 flex flex-col items-center gap-2">
            <Pagination page={pagination?.page || 1} totalPages={pagination?.totalPages || 1} onChange={setPage} />
            {pagination ? <p className="text-xs text-muted">{pagination.total} log {pagination.total === 1 ? 'entry' : 'entries'}</p> : null}
          </div>
        </>
      )}
    </div>
  );
}
