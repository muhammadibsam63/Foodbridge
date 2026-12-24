'use client';

import Link from 'next/link';
import {
  faArrowRight,
  faCheck,
  faCircleExclamation,
  faClock,
  faRotateRight,
  faTriangleExclamation,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import { cn } from '@/utils/cn';

// Shared premium building blocks for the donor + welfare dashboards.

export function SectionCard({ icon, title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn('card overflow-hidden', className)}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-gradient-to-r from-soft/80 to-graphite px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {icon ? (
              <span className="icon-tile !h-10 !w-10 !rounded-xl">
                <Icon icon={icon} className="h-[18px] w-[18px]" />
              </span>
            ) : null}
            <div className="min-w-0">
              <h2 className="font-display text-[17px] font-bold leading-tight text-ink">{title}</h2>
              {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p> : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn('p-5 sm:p-6', bodyClassName)}>{children}</div>
    </section>
  );
}

export function ViewAllLink({ href, label = 'View all' }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-[13px] font-semibold text-emerald transition hover:text-softemerald"
    >
      {label}
      <Icon icon={faArrowRight} className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function ErrorCard({ message, onRetry, backHref, backLabel = 'Go back', className }) {
  return (
    <div className={cn('card px-6 py-12 text-center', className)} role="alert">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FBEAE7] text-danger">
        <Icon icon={faCircleExclamation} className="h-6 w-6" />
      </span>
      <h2 className="mt-4 font-display text-lg font-bold text-ink">Something went wrong</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">{message || 'Please try again.'}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        {onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            <Icon icon={faRotateRight} className="h-4 w-4" />
            Try again
          </Button>
        ) : null}
        {backHref ? (
          <Button href={backHref} variant={onRetry ? 'ghost' : 'primary'}>
            {backLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function InfoTile({ icon, label, value, sub, className }) {
  return (
    <div className={cn('rounded-2xl border border-line bg-soft/60 p-4 transition hover:border-emerald/30 hover:bg-mint/40', className)}>
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
        {icon ? <Icon icon={icon} className="h-3.5 w-3.5 text-emerald" /> : null}
        {label}
      </p>
      <p className="mt-1.5 break-words text-sm font-semibold leading-relaxed text-ink">{value}</p>
      {sub ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{sub}</p> : null}
    </div>
  );
}

const BANNER_TONES = {
  amber: 'border-[#A9DCC2] bg-[#E8F7EF] text-[#96690F]',
  red: 'border-[#EFC4BE] bg-[#FBEAE7] text-[#B23A2E]',
  green: 'border-emerald-100 bg-mint/60 text-softemerald',
  slate: 'border-line bg-graphite text-muted',
};
const BANNER_ICON_TONES = {
  amber: 'bg-graphite text-[#96690F]',
  red: 'bg-graphite text-[#B23A2E]',
  green: 'bg-graphite text-softemerald',
  slate: 'bg-soft text-softemerald',
};

export function AlertBanner({ tone = 'amber', icon = faTriangleExclamation, title, children, action, className }) {
  return (
    <div className={cn('rounded-2xl border p-5', BANNER_TONES[tone] || BANNER_TONES.amber, className)} role="status">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-soft', BANNER_ICON_TONES[tone] || BANNER_ICON_TONES.amber)}>
            <Icon icon={icon} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            {title ? <h2 className="text-[15px] font-bold leading-snug">{title}</h2> : null}
            {children ? <div className="mt-1 text-sm leading-relaxed opacity-90">{children}</div> : null}
          </div>
        </div>
        {action ? <div className="shrink-0 pl-[52px] sm:pl-0">{action}</div> : null}
      </div>
    </div>
  );
}

// Lifecycle progress: a filled track plus labelled step tiles.
// steps: [{ label, state: 'done' | 'current' | 'todo' | 'bad', at }]
export function ProgressSteps({ steps = [], className }) {
  if (!steps.length) return null;
  const doneCount = steps.filter((s) => s.state === 'done').length;
  const pct = Math.round((doneCount / steps.length) * 100);
  const cols = steps.length >= 5 ? 'grid-cols-2 sm:grid-cols-5' : steps.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3';
  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-soft" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
          <div
            className="h-full rounded-full bg-gradient-to-r from-goldmuted via-gold to-emeralddeep transition-[width] duration-700"
            style={{ width: `${Math.max(pct, steps.some((s) => s.state === 'current') ? 8 : 0)}%` }}
          />
        </div>
        <span className="num shrink-0 text-xs font-bold text-softemerald">{pct}%</span>
      </div>
      <ol className={cn('mt-3 grid gap-2', cols)}>
        {steps.map((step) => (
          <li
            key={step.label}
            className={cn(
              'rounded-xl border px-3 py-2.5 transition',
              step.state === 'done' && 'border-emerald-100 bg-mint/60',
              step.state === 'current' && 'border-emerald/50 bg-graphite shadow-soft ring-2 ring-emerald/10',
              step.state === 'todo' && 'border-line bg-canvas',
              step.state === 'bad' && 'border-[#EFC4BE] bg-[#FBEAE7]'
            )}
          >
            <p
              className={cn(
                'flex items-center gap-1.5 text-xs font-semibold leading-snug',
                step.state === 'done' && 'text-softemerald',
                step.state === 'current' && 'text-emerald',
                step.state === 'todo' && 'text-muted',
                step.state === 'bad' && 'text-[#B23A2E]'
              )}
            >
              <Icon
                icon={step.state === 'done' ? faCheck : step.state === 'bad' ? faXmark : faClock}
                className={cn('h-3.5 w-3.5 shrink-0', step.state === 'current' && 'animate-pulseSoft')}
              />
              {step.label}
            </p>
            {step.at ? <p className="mt-1 pl-5 text-[11px] leading-snug text-muted">{step.at}</p> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function QuickAction({ href, icon, title, description, tone = 'mint' }) {
  const tones = {
    mint: 'bg-mint text-softemerald',
    forest: 'bg-forest text-white',
    amber: 'bg-[#FBF3E2] text-[#96690F]',
    white: 'bg-soft text-softemerald',
  };
  return (
    <Link
      href={href}
      className="card card-hover group flex min-h-[76px] items-center gap-3.5 p-4 active:scale-[0.99]"
    >
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105', tones[tone] || tones.mint)}>
        <Icon icon={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-ink group-hover:text-softemerald">{title}</span>
        {description ? <span className="mt-0.5 block text-xs leading-relaxed text-muted">{description}</span> : null}
      </span>
      <Icon icon={faArrowRight} className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-emerald" />
    </Link>
  );
}

export function FormAlert({ message, className }) {
  if (!message) return null;
  return (
    <div
      className={cn('flex items-start gap-2.5 rounded-2xl border border-[#EFC4BE] bg-[#FBEAE7] px-4 py-3.5 text-sm leading-relaxed text-[#B23A2E]', className)}
      role="alert"
    >
      <Icon icon={faCircleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
      <p>{message}</p>
    </div>
  );
}
