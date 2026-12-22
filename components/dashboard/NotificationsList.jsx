'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Inbox } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { relativeTime, formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import Tabs from '@/components/ui/Tabs';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

export default function NotificationsList() {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [marking, setMarking] = useState(false);
  const { data, loading, error, reload, setData } = useFetch(
    `/api/notifications?page=${page}&limit=12${filter === 'unread' ? '&unread=1' : ''}`
  );

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  async function openNotification(item) {
    if (!item.read) {
      try {
        await apiFetch(`/api/notifications/${item._id}/read`, { method: 'POST' });
        setData((prev) =>
          prev
            ? {
                ...prev,
                unreadCount: Math.max(0, prev.unreadCount - 1),
                notifications: prev.notifications.map((n) => (n._id === item._id ? { ...n, read: true } : n)),
              }
            : prev
        );
      } catch {
        /* navigation still works */
      }
    }
    if (item.link) router.push(item.link);
  }

  async function markAllRead() {
    setMarking(true);
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      toast.success('All notifications marked as read');
      reload({ silent: true });
    } catch (err) {
      toast.error('Could not update notifications', err.message);
    } finally {
      setMarking(false);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: 'Unread', count: unreadCount },
          ]}
          value={filter}
          onChange={(value) => {
            setFilter(value);
            setPage(1);
          }}
          className="w-full sm:w-auto"
        />
        <Button variant="outline" size="sm" onClick={markAllRead} loading={marking} disabled={!unreadCount}>
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Mark all read
        </Button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={3} />
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => reload()}>
            Try again
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Updates about donation requests, pickups, verification and your account will appear here."
        />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {notifications.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => openNotification(item)}
              className={cn('flex w-full items-start gap-3.5 px-5 py-4 text-left transition hover:bg-canvas', !item.read && 'bg-emerald-50/40')}
            >
              <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', item.read ? 'bg-canvas text-muted' : 'bg-mint text-forest')}>
                <Inbox className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-sm font-semibold text-ink">{item.title}</span>
                  <span className="text-[11px] text-muted" title={formatDateTime(item.createdAt)}>
                    {relativeTime(item.createdAt)}
                  </span>
                </span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted">{item.message}</span>
                {item.link ? <span className="mt-1.5 inline-block text-xs font-semibold text-emerald">Open →</span> : null}
              </span>
              {!item.read ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald" aria-label="Unread" /> : null}
            </button>
          ))}
        </div>
      )}

      {data?.pagination ? (
        <Pagination className="mt-6" page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
      ) : null}
    </div>
  );
}
