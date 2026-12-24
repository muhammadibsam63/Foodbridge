'use client';

import { useState } from 'react';
import {
  faBoxesStacked,
  faCircleCheck,
  faDatabase,
  faFlask,
  faHandHoldingHeart,
  faPeopleGroup,
  faRotateLeft,
  faSeedling,
  faShieldHalved,
  faTruckFast,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import PageHeader from '@/components/dashboard/PageHeader';
import { PageLoader } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { isPublicDemoMode } from '@/lib/demoMode';
import { ErrorCard } from '../_shared';

// Demo Controls — talks to the demo backend at /api/admin/demo:
//   GET  -> { demoMode, database?, counts: { users, donations, ... }, seededAt? }
//   POST { action: 'seed' | 'reset' } -> { message, counts? }
// The page is gated on NEXT_PUBLIC_DEMO_MODE for display; the API itself
// must enforce the server-only DEMO_MODE flag before seeding or resetting.

const COUNT_META = [
  { key: 'users', label: 'Demo users', icon: faUsers },
  { key: 'donations', label: 'Donations', icon: faHandHoldingHeart },
  { key: 'requests', label: 'Requests', icon: faPeopleGroup },
  { key: 'pickups', label: 'Pickups', icon: faTruckFast },
  { key: 'distributions', label: 'Distributions', icon: faBoxesStacked },
  { key: 'organizations', label: 'Organizations', icon: faShieldHalved },
];

function readCounts(data) {
  if (!data) return null;
  return data.counts || data.stats || data.data?.counts || null;
}

function DemoOffState() {
  return (
    <div>
      <PageHeader
        eyebrow="Demo Controls"
        title="Demo mode is off"
        description="This environment is running on production data, so demo seeding and reset are disabled here. Nothing on this page can change real records."
      />
      <div className="card max-w-3xl p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-softemerald">
          <Icon icon={faFlask} className="h-6 w-6" />
        </span>
        <h2 className="mt-4 font-display text-lg font-extrabold tracking-tight text-ink">
          To run a presentation environment
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Use a separate deployment (or a local run) with its own isolated demo database, and set these
          environment variables there — never on the production deployment:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-2xl bg-forest-900 px-5 py-4 text-[13px] leading-relaxed text-emerald-50">
{`DEMO_MODE=true
NEXT_PUBLIC_DEMO_MODE=true
DEMO_MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/foodbridge_demo`}
        </pre>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Then restart or redeploy that environment and sign in with the demo admin account. This page will
          show the demo data counts with Seed and Reset controls. Full instructions are in{' '}
          <code className="rounded bg-soft px-1.5 py-0.5 font-mono text-[13px] text-ink">DEMO_GUIDE.md</code>{' '}
          at the project root.
        </p>
      </div>
    </div>
  );
}

export default function AdminDemoPage() {
  const toast = useToast();
  const demoOn = isPublicDemoMode();
  const { data, loading, error, reload } = useFetch(demoOn ? '/api/admin/demo' : null);
  const [confirmAction, setConfirmAction] = useState(null); // 'seed' | 'reset' | null
  const [busyAction, setBusyAction] = useState('');
  const [actionError, setActionError] = useState('');
  const [lastResult, setLastResult] = useState('');

  if (!demoOn) return <DemoOffState />;

  if (loading) return <PageLoader label="Loading demo controls…" />;
  if (error) {
    return (
      <div>
        <PageHeader eyebrow="Demo Controls" title="Demo Controls" />
        <ErrorCard message={error} onRetry={() => reload()} />
      </div>
    );
  }

  const counts = readCounts(data);
  const database = data?.database || data?.dbName || 'foodbridge_demo';
  const seededAt = data?.seededAt || data?.lastSeededAt || data?.lastResetAt || '';

  async function runAction(action) {
    setBusyAction(action);
    setActionError('');
    setLastResult('');
    try {
      const res = await apiFetch('/api/admin/demo', { method: 'POST', body: { action } });
      const message =
        res.message || (action === 'reset' ? 'Demo data has been reset.' : 'Demo data has been seeded.');
      setLastResult(message);
      toast.success(action === 'reset' ? 'Demo data reset' : 'Demo data seeded', message);
      setConfirmAction(null);
      reload({ silent: true });
    } catch (err) {
      setActionError(err.message || 'The demo action failed. Please try again.');
      toast.error(action === 'reset' ? 'Could not reset demo data' : 'Could not seed demo data', err.message);
      setConfirmAction(null);
    } finally {
      setBusyAction('');
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Demo Controls"
        title="Demo Controls"
        description="Seed or reset the presentation data. This only affects the isolated demo database — real production data is never touched."
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B7791F]/40 bg-[#E8F7EF] px-3 py-1.5 text-xs font-bold text-[#96690F]">
          <Icon icon={faFlask} className="h-3.5 w-3.5" />
          Demo mode is ON
        </span>
      </PageHeader>

      {actionError ? (
        <p className="mb-5 flex items-start gap-2 rounded-2xl border border-[#EFC4BE] bg-[#FBEAE7] px-4 py-3 text-sm font-medium text-[#B23A2E]" role="alert">
          {actionError}
        </p>
      ) : null}
      {lastResult ? (
        <p className="mb-5 flex items-start gap-2 rounded-2xl border border-emerald-100 bg-mint/80 px-4 py-3 text-sm font-medium text-softemerald" role="status">
          <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0" />
          {lastResult}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-6 sm:p-7" aria-label="Current demo data">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold tracking-tight text-ink">Current demo data</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
              <Icon icon={faDatabase} className="h-3.5 w-3.5 text-emerald" />
              Database: <span className="font-mono text-ink">{database}</span>
            </span>
          </div>

          {counts ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {COUNT_META.map((item) => (
                <div key={item.key} className="rounded-2xl border border-line bg-soft/60 px-4 py-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-graphite text-emerald shadow-soft">
                    <Icon icon={item.icon} className="h-4 w-4" />
                  </span>
                  <p className="num mt-3 font-display text-2xl font-extrabold leading-none text-ink">
                    {counts[item.key] ?? 0}
                  </p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted">{item.label}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-2xl border border-dashed border-line bg-soft/50 px-4 py-5 text-sm leading-relaxed text-muted">
              Demo counts are not available yet. Seed the demo data to create the presentation accounts,
              donations and pickups.
            </p>
          )}

          {seededAt ? (
            <p className="mt-4 text-xs text-muted">
              Last seeded/reset: {new Date(seededAt).toLocaleString()}
            </p>
          ) : null}
        </section>

        <section className="card flex flex-col p-6 sm:p-7" aria-label="Demo actions">
          <h2 className="font-display text-lg font-extrabold tracking-tight text-ink">Presentation actions</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            <strong className="text-ink">Seed</strong> creates any missing demo accounts and sample records.{' '}
            <strong className="text-ink">Reset</strong> clears the demo database and restores the original
            presentation data — use it before every presentation.
          </p>

          <div className="mt-6 space-y-3">
            <Button
              className="w-full"
              size="lg"
              loading={busyAction === 'seed'}
              disabled={Boolean(busyAction)}
              onClick={() => setConfirmAction('seed')}
            >
              {!busyAction ? <Icon icon={faSeedling} className="h-4 w-4" /> : null}
              {busyAction === 'seed' ? 'Seeding demo data…' : 'Seed demo data'}
            </Button>
            <Button
              variant="dangerSoft"
              className="w-full"
              size="lg"
              loading={busyAction === 'reset'}
              disabled={Boolean(busyAction)}
              onClick={() => setConfirmAction('reset')}
            >
              {!busyAction ? <Icon icon={faRotateLeft} className="h-4 w-4" /> : null}
              {busyAction === 'reset' ? 'Resetting demo data…' : 'Reset demo data'}
            </Button>
          </div>

          <p className="mt-auto flex items-start gap-2 pt-6 text-xs leading-relaxed text-muted">
            <Icon icon={faShieldHalved} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
            Both actions run only against the isolated demo database and are recorded in the activity log.
          </p>
        </section>
      </div>

      <ConfirmDialog
        open={confirmAction === 'seed'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => runAction('seed')}
        title="Seed demo data?"
        description="Missing demo accounts and sample records will be created in the demo database. Existing demo records are kept."
        confirmLabel="Seed demo data"
        loading={busyAction === 'seed'}
      />
      <ConfirmDialog
        open={confirmAction === 'reset'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => runAction('reset')}
        title="Reset demo data?"
        description="All current demo records will be deleted and the original presentation data will be restored. Production data is not affected."
        confirmLabel="Reset demo data"
        tone="danger"
        loading={busyAction === 'reset'}
      />
    </div>
  );
}
