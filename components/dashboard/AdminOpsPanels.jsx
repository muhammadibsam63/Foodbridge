'use client';

import { useEffect, useState } from 'react';
import {
  faChartColumn,
  faCircleCheck,
  faFloppyDisk,
  faHeartPulse,
  faShieldHalved,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { apiFetch } from '@/utils/api';
import { cn } from '@/utils/cn';

/* Minimal admin operations panels (FoodBridge 2.0): abuse-report queue,
   system health, AI usage and platform config. Each talks to its real
   admin API and shows loading / error / empty states honestly. */

function Panel({ icon, title, hint, children, className }) {
  return (
    <section className={cn('card p-5 sm:p-6', className)} aria-label={title}>
      <h2 className="flex items-center gap-2.5 font-display text-[16px] font-extrabold text-ivory">
        <span className="icon-tile h-9 w-9 rounded-xl">
          <Icon icon={icon} className="h-4 w-4" />
        </span>
        {title}
      </h2>
      {hint ? <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{hint}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function State({ loading, error, empty, emptyText }) {
  if (loading) return <p className="text-sm text-muted" role="status">Loading…</p>;
  if (error) return <p className="text-sm font-medium text-[#D89A91]" role="alert">{error}</p>;
  if (empty) return <p className="text-sm text-muted">{emptyText}</p>;
  return null;
}

export function AbuseReportsPanel({ className }) {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  async function load(nextStatus = status) {
    setLoading(true);
    setError('');
    try {
      const qs = nextStatus ? `?status=${nextStatus}&limit=20` : '?limit=20';
      setData(await apiFetch(`/api/admin/abuse-reports${qs}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(''); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function act(id, next) {
    setBusyId(id);
    try {
      const res = await apiFetch(`/api/admin/abuse-reports/${id}`, { method: 'PATCH', body: { status: next } });
      toast.success(res.message || 'Report updated');
      await load();
    } catch (err) {
      toast.error('Could not update report', err.message);
    } finally {
      setBusyId('');
    }
  }

  const reports = data?.reports || [];
  const counts = data?.counts || {};
  return (
    <Panel
      icon={faShieldHalved}
      title="Abuse & safety reports"
      hint={`User-submitted reports about donations, accounts and organizations. Open: ${counts.open || 0} · Reviewing: ${counts.reviewing || 0} · Resolved: ${counts.resolved || 0} · Dismissed: ${counts.dismissed || 0}.`}
      className={className}
    >
      <div className="mb-4 max-w-xs">
        <Select
          id="abuse-status"
          label="Filter by status"
          value={status}
          onChange={(e) => { setStatus(e.target.value); load(e.target.value); }}
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="reviewing">Reviewing</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </Select>
      </div>
      <State loading={loading} error={error} empty={!loading && !error && !reports.length} emptyText="No reports in this queue. New user reports will appear here." />
      {reports.length ? (
        <ul className="divide-y divide-line">
          {reports.map((r) => (
            <li key={r._id} className="py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge border-gold/40 bg-[#2E2A1E] text-gold-soft">{String(r.category || '').replaceAll('_', ' ')}</span>
                <span className="badge border-line bg-charcoal text-cream/80">{r.status}</span>
                <span className="text-xs text-muted">
                  {r.targetType} · by {r.reporterInfo?.name || 'a user'} · {r.createdAt ? new Date(r.createdAt).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' }) : ''}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-cream">{r.description}</p>
              {['open', 'reviewing'].includes(r.status) ? (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {r.status === 'open' ? (
                    <Button size="sm" variant="outline" loading={busyId === r._id} onClick={() => act(r._id, 'reviewing')}>Start reviewing</Button>
                  ) : null}
                  <Button size="sm" loading={busyId === r._id} onClick={() => act(r._id, 'resolved')}>Resolve</Button>
                  <Button size="sm" variant="ghost" loading={busyId === r._id} onClick={() => act(r._id, 'dismissed')}>Dismiss</Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}

export function HealthPanel({ className }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    apiFetch('/api/admin/health')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  const rows = data
    ? [
        ['Status', data.status],
        ['Database', `${data.database?.state || 'unknown'}${data.database?.pingMs != null ? ` · ping ${data.database.pingMs}ms` : ''}`],
        ['Users / donations', `${data.counts?.users ?? '—'} / ${data.counts?.donations ?? '—'} (${data.counts?.liveDonations ?? '—'} live)`],
        ['Pending requests / active pickups', `${data.counts?.pendingRequests ?? '—'} / ${data.counts?.activePickups ?? '—'} (${data.counts?.lockedPickups ?? 0} locked)`],
        ['Open reports / unread notifications', `${data.counts?.openReports ?? '—'} / ${data.counts?.unreadNotifications ?? '—'}`],
        ['AI', data.integrations?.ai || 'unknown'],
        ['Email', data.integrations?.email || 'unknown'],
        ['Uploads', data.integrations?.uploads || 'unknown'],
        ['Process uptime', data.process?.uptimeSeconds != null ? `${Math.round(data.process.uptimeSeconds / 60)} min · ${data.process.nodeVersion}` : '—'],
      ]
    : [];
  return (
    <Panel icon={faHeartPulse} title="System health" hint="Live database, queue and integration status. Configuration is shown as booleans only — never secret values." className={className}>
      <State loading={loading} error={error} empty={false} />
      {rows.length ? (
        <dl className="grid gap-2.5 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-line bg-charcoal/60 px-4 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</dt>
              <dd className="num mt-1 break-words text-sm font-semibold text-cream">{String(value)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </Panel>
  );
}

export function AiUsagePanel({ className }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    apiFetch('/api/admin/ai-usage?days=30')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  return (
    <Panel icon={faChartColumn} title="AI usage (30 days)" hint="Counts from audit logs only — prompts and replies are never stored here. Calls before usage logging was added are not included." className={className}>
      <State loading={loading} error={error} empty={!loading && !error && !data?.total} emptyText="No AI calls logged in the last 30 days yet." />
      {data?.total ? (
        <div className="space-y-4">
          <p className="num text-sm text-cream"><strong className="text-gold">{data.total}</strong> AI calls in the last {data.rangeDays} days.</p>
          {data.byFeature?.length ? (
            <ul className="divide-y divide-line">
              {data.byFeature.map((row) => (
                <li key={row.feature} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="font-semibold capitalize text-cream">{String(row.feature).replaceAll('_', ' ')}</span>
                  <span className="num text-muted">
                    {row.count} calls · {row.successes} ok{row.avgLatencyMs ? ` · avg ${row.avgLatencyMs}ms` : ''}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {data.byRole?.length ? (
            <p className="text-[13px] text-muted">By role: {data.byRole.map((r) => `${r.role || 'unknown'} ${r.count}`).join(' · ')}</p>
          ) : null}
        </div>
      ) : null}
    </Panel>
  );
}

export function PlatformConfigPanel({ className }) {
  const toast = useToast();
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    apiFetch('/api/admin/platform-config')
      .then((res) => setConfig(res.config))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/api/admin/platform-config', {
        method: 'PATCH',
        body: {
          maintenanceMode: !!config.maintenanceMode,
          registrationsOpen: !!config.registrationsOpen,
          announcement: config.announcement || '',
          maxDonationQuantity: Number(config.maxDonationQuantity),
          pickupCodeMaxAttempts: Number(config.pickupCodeMaxAttempts),
          expiryReminderHours: Number(config.expiryReminderHours),
        },
      });
      setConfig(res.config);
      toast.success(res.message || 'Platform config saved');
    } catch (err) {
      toast.error('Could not save platform config', err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel icon={faFloppyDisk} title="Platform config" hint="Operational switches stored in the database. Note: maintenance mode is recorded here but is not yet enforced across the site." className={className}>
      <State loading={loading} error={error} empty={false} />
      {config ? (
        <form onSubmit={save} className="space-y-4">
          <label className="flex min-h-[44px] items-center justify-between gap-4 rounded-2xl border border-line bg-charcoal/60 px-4 py-3">
            <span className="text-sm font-semibold text-cream">Registrations open</span>
            <input type="checkbox" className="h-5 w-5 accent-[#C8A96B]" checked={!!config.registrationsOpen} onChange={(e) => setConfig({ ...config, registrationsOpen: e.target.checked })} />
          </label>
          <label className="flex min-h-[44px] items-center justify-between gap-4 rounded-2xl border border-line bg-charcoal/60 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-cream">
              <Icon icon={faTriangleExclamation} className="h-4 w-4 text-gold" /> Maintenance mode (not yet enforced)
            </span>
            <input type="checkbox" className="h-5 w-5 accent-[#C8A96B]" checked={!!config.maintenanceMode} onChange={(e) => setConfig({ ...config, maintenanceMode: e.target.checked })} />
          </label>
          <Input id="pc-announcement" label="Announcement (optional)" maxLength={240} value={config.announcement || ''} onChange={(e) => setConfig({ ...config, announcement: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input id="pc-maxqty" label="Max donation quantity" type="number" min="1" max="100000" value={config.maxDonationQuantity} onChange={(e) => setConfig({ ...config, maxDonationQuantity: e.target.value })} />
            <Input id="pc-attempts" label="Pickup code max attempts" type="number" min="3" max="20" value={config.pickupCodeMaxAttempts} onChange={(e) => setConfig({ ...config, pickupCodeMaxAttempts: e.target.value })} />
            <Input id="pc-reminder" label="Expiry reminder (hours before)" type="number" min="1" max="72" value={config.expiryReminderHours} onChange={(e) => setConfig({ ...config, expiryReminderHours: e.target.value })} />
          </div>
          <Button type="submit" loading={saving}>
            {!saving ? <Icon icon={faCircleCheck} className="h-4 w-4" /> : null}
            Save platform config
          </Button>
        </form>
      ) : null}
    </Panel>
  );
}
