'use client';

import { useState } from 'react';
import {
  faArrowTrendUp,
  faBoxOpen,
  faChartColumn,
  faCircleCheck,
  faLightbulb,
  faLocationDot,
  faTriangleExclamation,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { relativeTime } from '@/utils/format';
import PageHeader from '@/components/dashboard/PageHeader';
import { AiUsagePanel } from '@/components/dashboard/AdminOpsPanels';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { ErrorCard } from '../_shared';

function FactBox({ label, value, hint, tone = 'mint' }) {
  const tones = { mint: 'bg-mint text-softemerald', amber: 'bg-[#FBF3E2] text-[#96690F]', white: 'bg-canvas text-softemerald', forest: 'bg-forest text-white' };
  return (
    <div className="rounded-2xl border border-line bg-graphite p-4 transition hover:border-emerald/30 hover:shadow-lift">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="num mt-1.5 font-display text-2xl font-extrabold leading-none text-ink">
        <span className={`inline-flex min-w-9 items-center justify-center rounded-lg px-1.5 py-0.5 ${tones[tone] || tones.mint}`}>{value}</span>
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted">{hint}</p> : null}
    </div>
  );
}

function InsightList({ title, items, icon, tone = 'mint' }) {
  if (!items?.length) return null;
  const tones = { mint: 'bg-mint text-softemerald', amber: 'bg-[#FBF3E2] text-[#96690F]', forest: 'bg-forest text-white', white: 'bg-canvas text-softemerald' };
  return (
    <section className="card card-hover p-5 sm:p-6">
      <h3 className="flex items-center gap-2.5 font-display text-[16px] font-bold text-ink">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone] || tones.mint}`}>
          <Icon icon={icon} className="h-4 w-4" />
        </span>
        {title}
      </h3>
      <ul className="mt-3.5 space-y-2.5">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink/85">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-fresh" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AdminAiInsightsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/api/ai/insights');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [notConfigured, setNotConfigured] = useState(false);
  const [fresh, setFresh] = useState(null);

  const facts = data?.facts;
  const insights = fresh?.insights || data?.insights;
  const generatedAt = fresh?.generatedAt || data?.generatedAt;
  // The API reports only whether AI is configured (no provider/model name), so the
  // label stays honest: "AI analysis" when configured, "not configured" otherwise.
  const aiConfigured = data?.aiConfigured && !notConfigured;
  const totals = facts?.totals;
  const operations = facts?.operations;

  async function generate() {
    setGenerating(true);
    setGenError('');
    try {
      const res = await apiFetch('/api/ai/insights', { method: 'POST' });
      setFresh({ insights: res.insights, generatedAt: res.generatedAt });
      toast.success('AI insights generated', 'The analysis is based on the verified statistics on this page.');
    } catch (err) {
      if (err.code === 'AI_NOT_CONFIGURED' || err.status === 503) {
        setNotConfigured(true);
        setGenError('AI is not configured on this server yet. Add OPENROUTER_API_KEY (or GEMINI_API_KEY) to the environment and restart the server.');
      } else {
        setGenError(err.message);
      }
      toast.error('Could not generate insights', err.message);
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return <PageLoader label="Loading facts and insights…" />;
  if (error || !facts) {
    return (
      <div>
        <PageHeader eyebrow="AI Insights" title="AI impact insights" />
        <ErrorCard message={error || 'Could not load AI insights.'} onRetry={() => reload()} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="AI Insights"
        title="AI impact insights"
        description="The AI reads the verified statistics below and explains trends, popular categories, active areas, bottlenecks and improvement ideas. The numbers always come from the database; AI never adds or invents statistics."
      >
        <Badge tone={aiConfigured ? 'mint' : 'amber'} className="px-3 py-1">
          <Icon icon={faWandMagicSparkles} className="h-3.5 w-3.5" />
          {aiConfigured ? 'AI analysis available' : 'AI not configured'}
        </Badge>
        <Button onClick={generate} loading={generating} disabled={!aiConfigured}>
          {!generating ? <Icon icon={faWandMagicSparkles} className="h-4 w-4" /> : null}
          {generating ? 'Generating…' : insights ? 'Regenerate insights' : 'Generate insights'}
        </Button>
      </PageHeader>

      {!aiConfigured ? (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#A9DCC2] bg-[#E8F7EF] p-5 sm:flex-row sm:items-start">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-graphite text-[#96690F]">
            <Icon icon={faTriangleExclamation} className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-[15px] font-bold text-[#96690F]">AI is not configured on this server</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#96690F]">
              Set <code className="rounded bg-graphite/70 px-1.5 py-0.5 font-mono text-xs">OPENROUTER_API_KEY</code> (or{' '}
              <code className="rounded bg-graphite/70 px-1.5 py-0.5 font-mono text-xs">GEMINI_API_KEY</code>) in your environment
              and restart the server to enable AI insight generation. The verified platform facts below are always
              available because they come straight from the database.
            </p>
          </div>
        </div>
      ) : null}

      {genError && aiConfigured ? (
        <p className="mb-6 flex items-start gap-2 rounded-xl border border-[#EFC4BE] bg-[#FBEAE7] px-4 py-3 text-sm text-[#B23A2E]" role="alert">
          <Icon icon={faTriangleExclamation} className="mt-0.5 h-4 w-4 shrink-0" /> {genError}
        </p>
      ) : null}

      {/* Verified facts from the database */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-ink">
              <span className="icon-tile !h-9 !w-9 !rounded-xl"><Icon icon={faChartColumn} className="h-4 w-4" /></span>
              Verified platform facts
            </h2>
            <p className="mt-1 text-xs text-muted">Computed from the database {relativeTime(facts.generatedAt)} · this is the only data given to the AI</p>
          </div>
          <Badge tone="green">From database</Badge>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <FactBox label="Total donations" value={totals.totalDonations} hint={`${totals.byStatus?.completed || 0} completed · ${totals.byStatus?.available || 0} available now`} tone="forest" />
          <FactBox label="Completion rate" value={`${totals.completionRate}%`} hint={`${totals.closedDonations} closed donations (completed, cancelled, expired, rejected)`} />
          <FactBox label="Expired or cancelled" value={totals.expiredOrCancelled} hint="Listings that did not reach a pickup" tone="amber" />
          <FactBox label="Pending requests" value={operations.pendingRequests} hint="Waiting for donor approval" tone={operations.pendingRequests > 0 ? 'amber' : 'mint'} />
          <FactBox label="Approved, not completed" value={operations.approvedRequestsNotCompleted} hint="Accepted requests still in progress" />
          <FactBox label="Overdue pickups" value={operations.overdueAcceptedNotPickedUp} hint="Accepted donations past their pickup window" tone={operations.overdueAcceptedNotPickedUp > 0 ? 'amber' : 'mint'} />
          <FactBox label="Organizations pending review" value={operations.pendingVerifications} hint="Waiting for admin verification" tone={operations.pendingVerifications > 0 ? 'amber' : 'mint'} />
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-3">
          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
              <Icon icon={faArrowTrendUp} className="h-3.5 w-3.5" /> Recent months
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13px]">
              {facts.monthly.map((m) => (
                <li key={m.month} className="flex items-center justify-between gap-2">
                  <span className="text-muted">{m.month}</span>
                  <span className="num font-medium text-ink">{m.donations} listed · {m.completed} completed</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
              <Icon icon={faBoxOpen} className="h-3.5 w-3.5" /> Top categories
            </h3>
            {facts.categories.length ? (
              <ul className="mt-2 space-y-1.5 text-[13px]">
                {facts.categories.map((c) => (
                  <li key={c.category} className="flex items-center justify-between gap-2">
                    <span className="text-muted">{c.category}</span>
                    <span className="num font-medium text-ink">{c.donations}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-[13px] text-muted">No category data yet.</p>}
          </div>
          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
              <Icon icon={faLocationDot} className="h-3.5 w-3.5" /> Most active areas
            </h3>
            {facts.areas.length ? (
              <ul className="mt-2 space-y-1.5 text-[13px]">
                {facts.areas.map((a) => (
                  <li key={a.area} className="flex items-center justify-between gap-2">
                    <span className="text-muted">{a.area}</span>
                    <span className="num font-medium text-ink">{a.donations} listed · {a.completed} completed</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-[13px] text-muted">No area data yet.</p>}
          </div>
        </div>
      </section>

      {/* AI analysis */}
      <div className="mt-6">
        {!insights ? (
          <section className="card p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-softemerald">
              <Icon icon={faWandMagicSparkles} className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-display text-lg font-bold text-ink">No AI analysis generated yet</h2>
            <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-muted">
              {aiConfigured
                ? 'Generate insights to get a short, honest analysis of the verified facts above: trends, categories, areas, bottlenecks and practical suggestions.'
                : 'Insight generation becomes available when an AI key is configured on the server. The verified facts above are always shown from the database.'}
            </p>
            <Button className="mt-5" onClick={generate} loading={generating} disabled={!aiConfigured}>
              {!generating ? <Icon icon={faWandMagicSparkles} className="h-4 w-4" /> : null}
              {generating ? 'Generating…' : 'Generate insights'}
            </Button>
          </section>
        ) : (
          <div className="space-y-5">
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-900 via-forest to-emerald p-6 text-white sm:p-7">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-fresh/25 blur-3xl" aria-hidden="true" />
              <div className="relative flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-50">
                  <Icon icon={faWandMagicSparkles} className="h-3.5 w-3.5" /> AI analysis
                </p>
                {generatedAt ? <p className="text-xs text-emerald-50/80">Generated {relativeTime(generatedAt)}</p> : null}
              </div>
              <h2 className="relative mt-4 max-w-3xl font-display text-xl font-bold leading-snug sm:text-2xl">{insights.headline || 'Platform analysis'}</h2>
              <p className="relative mt-3 text-[13px] leading-relaxed text-emerald-50/85">
                Based only on the verified facts shown above. Treat suggestions as ideas for review, not instructions.
              </p>
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
              <InsightList title="Donation trends" items={insights.trends} icon={faArrowTrendUp} />
              <InsightList title="Food categories" items={insights.categories} icon={faBoxOpen} tone="white" />
              <InsightList title="Areas" items={insights.areas} icon={faLocationDot} tone="forest" />
              <InsightList title="Operational bottlenecks" items={insights.bottlenecks} icon={faTriangleExclamation} tone="amber" />
            </div>
            <InsightList title="Improvement suggestions" items={insights.suggestions} icon={faLightbulb} tone="forest" />

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-graphite px-5 py-4 text-[13px] text-muted">
              <Icon icon={faCircleCheck} className="h-4 w-4 shrink-0 text-fresh" />
              <p>AI explains the data; the numbers were calculated by the platform. Refresh the facts anytime by reloading this page.</p>
              <Button variant="outline" size="sm" className="ml-auto" onClick={generate} loading={generating} disabled={!aiConfigured}>
                {generating ? 'Generating…' : 'Regenerate'}
              </Button>
            </div>
          </div>
        )}
      </div>
      <AiUsagePanel className="mt-6" />
    </div>
  );
}
