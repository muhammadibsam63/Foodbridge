'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  faArrowRight,
  faBell,
  faBoxOpen,
  faCheckDouble,
  faCircleCheck,
  faClipboardList,
  faQrcode,
  faShieldHalved,
  faTruckFast,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { relativeTime, formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import Icon from '@/components/ui/Icon';
import Tabs from '@/components/ui/Tabs';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/primitives';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard } from '@/components/dashboard/blocks';

// Pick an icon from the notification's own wording — display only.
function iconFor(item) {
  const text = `${item.title || ''} ${item.message || ''}`.toLowerCase();
  if (text.includes('pickup') && (text.includes('code') || text.includes('qr'))) return faQrcode;
  if (text.includes('pickup') || text.includes('collect')) return faTruckFast;
  if (text.includes('request')) return faClipboardList;
  if (text.includes('verif') || text.includes('approved')) return faShieldHalved;
  if (text.includes('complet') || text.includes('distribution')) return faCircleCheck;
  if (text.includes('donation')) return faBoxOpen;
  return faBell;
}

export default function NotificationsList() {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [marking, setMarking] = useState(false);
  const [openingId, setOpeningId] = useState('');
  const { data, loading, error, reload, setData } = useFetch(
    `/api/notifications?page=${page}&limit=12${filter === 'unread' ? '&unread=1' : ''}`
  );

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  async function openNotification(item) {
    if (openingId) return;
    setOpeningId(item._id);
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
    if (item.link) {
      router.push(item.link);
    } else {
      setOpeningId('');
    }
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
        <Button variant="outline" size="sm" className="min-h-10" onClick={markAllRead} loading={marking} disabled={!unreadCount}>
          {!marking ? <Icon icon={faCheckDouble} className="h-4 w-4" /> : null}
          Mark all read
        </Button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={faBell}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Updates about donation requests, pickups, verification and your account will appear here."
        />
      ) : (
        <Stagger depKey={`${filter}-${page}`} className="card divide-y divide-line overflow-hidden" stagger={0.04} y={8}>
          {notifications.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => openNotification(item)}
              disabled={openingId === item._id}
              className={cn(
                'group relative flex min-h-[72px] w-full items-start gap-3.5 px-5 py-4 text-left transition hover:bg-soft/70 active:bg-mint/50 disabled:opacity-70',
                !item.read && 'bg-emerald-50/50'
              )}
            >
              {!item.read ? <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-emerald to-fresh" aria-hidden="true" /> : null}
              <span
                className={cn(
                  'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105',
                  item.read ? 'bg-soft text-muted' : 'bg-mint text-forest'
                )}
              >
                <Icon icon={iconFor(item)} className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className={cn('text-sm text-ink', item.read ? 'font-medium' : 'font-bold')}>{item.title}</span>
                  <span className="shrink-0 text-[11px] text-muted" title={formatDateTime(item.createdAt)}>
                    {relativeTime(item.createdAt)}
                  </span>
                </span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted">{item.message}</span>
                {item.link ? (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald transition group-hover:text-forest">
                    Open
                    <Icon icon={faArrowRight} className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                ) : null}
              </span>
              {openingId === item._id ? (
                <Spinner className="mt-1.5 h-4 w-4 shrink-0" />
              ) : !item.read ? (
                <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-fresh shadow-[0_0_0_3px_#E8F7EF]" aria-label="Unread" />
              ) : null}
            </button>
          ))}
        </Stagger>
      )}

      {data?.pagination ? (
        <Pagination className="mt-6" page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
      ) : null}
    </div>
  );
}
