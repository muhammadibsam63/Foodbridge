'use client';

import { useEffect, useMemo, useState } from 'react';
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

const PREF_OPTIONS = [
  { key: 'requests', label: 'Donation requests', hint: 'New requests and request decisions' },
  { key: 'pickups', label: 'Pickups & deliveries', hint: 'Pickup codes, collections and deliveries' },
  { key: 'donations', label: 'Donation updates', hint: 'Completed, cancelled, expired and disputed donations' },
  { key: 'reminders', label: 'Expiry reminders', hint: 'Warnings before a pickup window closes' },
  { key: 'system', label: 'System announcements', hint: 'Platform news and maintenance notices' },
  { key: 'account', label: 'Account & verification', hint: 'Always delivered for your security', locked: true },
];
const DEFAULT_PREFS = { requests: true, pickups: true, donations: true, reminders: true, system: true, account: true };

function groupLabel(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return 'Earlier';
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return 'This week';
  return 'Earlier';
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
  const groups = useMemo(() => {
    const order = ['Today', 'Yesterday', 'This week', 'Earlier'];
    const map = new Map(order.map((label) => [label, []]));
    (data?.notifications || []).forEach((item) => map.get(groupLabel(item.createdAt)).push(item));
    return order.map((label) => ({ label, items: map.get(label) })).filter((g) => g.items.length);
  }, [data?.notifications]);

  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [prefsLoading, setPrefsLoading] = useState(false);
  const [prefsSaving, setPrefsSaving] = useState('');
  useEffect(() => {
    let alive = true;
    setPrefsLoading(true);
    apiFetch('/api/notifications/preferences')
      .then((res) => { if (alive && res?.preferences) setPrefs({ ...DEFAULT_PREFS, ...res.preferences, account: true }); })
      .catch(() => {})
      .finally(() => { if (alive) setPrefsLoading(false); });
    return () => { alive = false; };
  }, []);
  async function togglePref(key) {
    if (key === 'account' || prefsSaving) return;
    const previous = prefs;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setPrefsSaving(key);
    try {
      const res = await apiFetch('/api/notifications/preferences', { method: 'PATCH', body: { [key]: next[key] } });
      if (res?.preferences) setPrefs({ ...DEFAULT_PREFS, ...res.preferences, account: true });
      toast.success('Notification preferences saved');
    } catch (err) {
      setPrefs(previous);
      toast.error('Could not save preferences', err.message);
    } finally {
      setPrefsSaving('');
    }
  }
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
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-10"
            onClick={() => setPrefsOpen((v) => !v)}
            aria-expanded={prefsOpen}
            aria-controls="notification-preferences"
          >
            <Icon icon={faBell} className="h-4 w-4" />
            Preferences
          </Button>
          <Button variant="outline" size="sm" className="min-h-10" onClick={markAllRead} loading={marking} disabled={!unreadCount}>
          {!marking ? <Icon icon={faCheckDouble} className="h-4 w-4" /> : null}
            Mark all read
          </Button>
        </div>
      </div>

      {prefsOpen ? (
        <section id="notification-preferences" className="card mb-4 p-5" aria-label="Notification preferences">
          <h2 className="font-display text-[15px] font-extrabold text-ivory">Notification preferences</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Choose what FoodBridge notifies you about. Saved to your account.{prefsLoading ? ' Loading your saved choices…' : ''}
          </p>
          <ul className="mt-4 divide-y divide-line">
            {PREF_OPTIONS.map((option) => (
              <li key={option.key} className="flex min-h-[52px] items-center justify-between gap-4 py-2.5">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-cream">{option.label}</span>
                  <span className="block text-xs text-muted">{option.hint}</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(prefs[option.key])}
                  aria-label={option.label}
                  onClick={() => togglePref(option.key)}
                  disabled={option.locked || prefsLoading || prefsSaving === option.key}
                  className={cn(
                    'relative h-7 w-12 shrink-0 rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                    prefs[option.key] ? 'border-gold bg-gold' : 'border-line bg-charcoal'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all',
                      prefs[option.key] ? 'left-[26px] bg-obsidian' : 'left-1 bg-cream/70'
                    )}
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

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
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.label} aria-label={`${group.label} notifications`}>
              <h2 className="mb-2 flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
                <span className="gold-rule" aria-hidden="true" />
                {group.label}
                <span className="num text-gold">{group.items.length}</span>
              </h2>
              <Stagger depKey={`${filter}-${page}-${group.label}`} className="card divide-y divide-line overflow-hidden" stagger={0.04} y={8}>
                {group.items.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => openNotification(item)}
              disabled={openingId === item._id}
              className={cn(
                'group relative flex min-h-[72px] w-full items-start gap-3.5 px-5 py-4 text-left transition hover:bg-charcoal/60 active:bg-charcoal disabled:opacity-70',
                !item.read && 'bg-[#2E2A1E]/40'
              )}
            >
              {!item.read ? <span className="absolute inset-y-0 left-0 w-1 bg-gold" aria-hidden="true" /> : null}
              <span
                className={cn(
                  'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105',
                  item.read ? 'bg-charcoal text-muted' : 'border border-gold/30 bg-charcoal text-gold'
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
                  <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald transition group-hover:text-softemerald">
                    Open
                    <Icon icon={faArrowRight} className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                ) : null}
              </span>
              {openingId === item._id ? (
                <Spinner className="mt-1.5 h-4 w-4 shrink-0" />
              ) : !item.read ? (
                <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-gold shadow-[0_0_0_3px_rgba(200,169,107,0.25)]" aria-label="Unread" />
              ) : null}
                </button>
                ))}
              </Stagger>
            </section>
          ))}
        </div>
      )}

      {data?.pagination ? (
        <Pagination className="mt-6" page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
      ) : null}
    </div>
  );
}
