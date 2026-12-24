'use client';

import { forwardRef, useEffect, useRef } from 'react';
import { faCircleCheck, faCircleExclamation, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { gsap } from '@/components/anim/gsap';
import { cn } from '@/utils/cn';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Gentle staggered entrance for elements marked [data-auth-animate] inside ref. */
export function useAuthEntrance(ref, deps = []) {
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return undefined;
    const targets = ref.current.querySelectorAll('[data-auth-animate]');
    if (!targets.length) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(targets, {
        y: 18,
        opacity: 0,
        duration: 0.55,
        ease: 'power3.out',
        stagger: 0.07,
        clearProps: 'transform,opacity',
      });
    }, ref);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Short horizontal shake used for server/validation errors. */
export function shakeElement(el) {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(el, { x: 0 }, { x: -7, duration: 0.055, repeat: 5, yoyo: true, ease: 'power1.inOut', clearProps: 'x' });
}

export function ErrorBanner({ message, children, className }) {
  const ref = useRef(null);
  useEffect(() => {
    if (message) shakeElement(ref.current);
  }, [message]);
  if (!message) return null;
  return (
    <div
      ref={ref}
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-2xl border border-[#EFC4BE] bg-[#FBEAE7] px-4 py-3 text-sm font-medium text-[#B23A2E]',
        className
      )}
    >
      <Icon icon={faCircleExclamation} className="mt-0.5 h-[18px] w-[18px] shrink-0" />
      <div className="min-w-0">
        <p>{message}</p>
        {children}
      </div>
    </div>
  );
}

export function AuthHeading({ eyebrow, title, description, align = 'left' }) {
  const centered = align === 'center';
  return (
    <div data-auth-animate className={centered ? 'text-center' : undefined}>
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <h1 className="mt-2 font-display text-[30px] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-[34px]">
        {title}
      </h1>
      {description ? (
        <p className={cn('mt-2.5 text-[15px] leading-relaxed text-muted', centered && 'mx-auto max-w-md')}>{description}</p>
      ) : null}
    </div>
  );
}

export function AuthCard({ children, className, ...props }) {
  return (
    <div
      data-auth-animate
      className={cn(
        'relative overflow-hidden rounded-3xl border border-line bg-graphite p-5 shadow-lift sm:p-7',
        className
      )}
      {...props}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-goldmuted via-gold to-emeralddeep"
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

function FieldShell({ id, label, optional, error, hint, children, labelAction }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="field-label mb-0">
          {label}
          {optional ? <span className="font-normal text-muted"> (optional)</span> : null}
        </label>
        {labelAction || null}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export const TextField = forwardRef(function TextField(
  { id, label, optional, error, hint, icon, labelAction, className, ...props },
  ref
) {
  return (
    <FieldShell id={id} label={label} optional={optional} error={error} hint={hint} labelAction={labelAction}>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <Icon icon={icon} className="h-4 w-4" />
          </span>
        ) : null}
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn('field-input h-[50px] rounded-2xl', icon && 'pl-11', error && 'field-input-error', className)}
          {...props}
        />
      </div>
    </FieldShell>
  );
});

export const PasswordField = forwardRef(function PasswordField(
  { id, label, error, hint, icon, show, onToggleShow, labelAction, className, ...props },
  ref
) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} labelAction={labelAction}>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <Icon icon={icon} className="h-4 w-4" />
          </span>
        ) : null}
        <input
          ref={ref}
          id={id}
          type={show ? 'text' : 'password'}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn('field-input h-[50px] rounded-2xl pr-12', icon && 'pl-11', error && 'field-input-error', className)}
          {...props}
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl p-2.5 text-muted transition hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/40"
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          <Icon icon={show ? faEyeSlash : faEye} className="h-[18px] w-[18px]" />
        </button>
      </div>
    </FieldShell>
  );
});

export const SelectField = forwardRef(function SelectField(
  { id, label, optional, error, hint, children, className, ...props },
  ref
) {
  return (
    <FieldShell id={id} label={label} optional={optional} error={error} hint={hint}>
      <select
        ref={ref}
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn('field-input h-[50px] rounded-2xl', error && 'field-input-error', className)}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
});

export const TextareaField = forwardRef(function TextareaField(
  { id, label, optional, error, hint, className, ...props },
  ref
) {
  return (
    <FieldShell id={id} label={label} optional={optional} error={error} hint={hint}>
      <textarea
        ref={ref}
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn('field-input resize-y rounded-2xl', error && 'field-input-error', className)}
        {...props}
      />
    </FieldShell>
  );
});

/** Animated status medallion for success / pending / error screens. */
export function StatusMedallion({ icon, tone = 'green', spin = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(ref.current, { scale: 0.55, opacity: 0, duration: 0.5, ease: 'back.out(1.9)', clearProps: 'transform,opacity' });
      gsap.from(ref.current.querySelector('[data-ring]'), {
        scale: 0.7,
        opacity: 0.55,
        duration: 0.9,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, ref);
    return () => ctx.revert();
  }, [icon, tone]);

  const tones = {
    green: 'bg-mint text-softemerald',
    amber: 'bg-[#FBF3E2] text-[#96690F]',
    red: 'bg-[#FBEAE7] text-[#B23A2E]',
    slate: 'bg-soft text-muted',
  };
  return (
    <span ref={ref} className="relative inline-flex">
      <span data-ring className={cn('absolute inset-0 rounded-[22px]', tones[tone] || tones.green)} aria-hidden="true" />
      <span
        className={cn(
          'relative flex h-14 w-14 items-center justify-center rounded-[22px]',
          tones[tone] || tones.green
        )}
      >
        <Icon icon={icon} className={cn('h-7 w-7', spin && 'animate-spin')} />
      </span>
    </span>
  );
}

export function PasswordChecklist({ value = '' }) {
  const rules = [
    { label: 'At least 8 characters', ok: value.length >= 8 },
    { label: 'Includes a letter', ok: /[A-Za-z]/.test(value) },
    { label: 'Includes a number', ok: /\d/.test(value) },
  ];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1" aria-label="Password requirements">
      {rules.map((rule) => (
        <li
          key={rule.label}
          className={cn('inline-flex items-center gap-1.5 text-[12.5px] font-medium', rule.ok ? 'text-emerald' : 'text-muted')}
        >
          <Icon icon={faCircleCheck} className="h-3.5 w-3.5" />
          {rule.label}
          <span className="sr-only">{rule.ok ? '(done)' : '(not yet)'}</span>
        </li>
      ))}
    </ul>
  );
}

/** Simple password strength meter (basic English). Pairs with PasswordChecklist. */
export function PasswordStrength({ value = '' }) {
  const checks = [
    value.length >= 8,
    value.length >= 12,
    /[A-Za-z]/.test(value) && /\d/.test(value),
    (/[a-z]/.test(value) && /[A-Z]/.test(value)) || /[^A-Za-z0-9]/.test(value),
  ];
  const score = value ? Math.max(1, checks.filter(Boolean).length) : 0;
  const levels = [
    { label: 'Enter a password', bar: 'bg-line', text: 'text-muted' },
    { label: 'Weak password', bar: 'bg-danger', text: 'text-danger' },
    { label: 'Fair password', bar: 'bg-warn', text: 'text-[#96690F]' },
    { label: 'Good password', bar: 'bg-fresh', text: 'text-emerald' },
    { label: 'Strong password', bar: 'bg-forest', text: 'text-softemerald' },
  ];
  const level = levels[score];
  return (
    <div className="mt-2.5" aria-live="polite">
      <div
        className="flex gap-1.5"
        role="meter"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={score}
        aria-valuetext={level.label}
      >
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', segment <= score ? level.bar : 'bg-line')}
          />
        ))}
      </div>
      <p className={cn('mt-1.5 text-[12.5px] font-semibold', level.text)}>
        {value ? `Password strength: ${level.label.replace(' password', '')}` : level.label}
        {value && score < 3 ? <span className="font-medium text-muted"> — use 12+ characters with letters and numbers.</span> : null}
      </p>
    </div>
  );
}

export function StepProgress({ steps, current, furthest, onSelect }) {
  return (
    <ol className="flex items-start" aria-label="Registration progress">
      {steps.map((label, index) => {
        const step = index + 1;
        const state = step < current ? 'done' : step === current ? 'current' : 'upcoming';
        const clickable = onSelect && step <= furthest && step !== current;
        const circle = (
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition',
              state === 'done' && 'border-emerald bg-emerald text-white',
              state === 'current' && 'border-emerald bg-mint text-softemerald ring-4 ring-emerald/10',
              state === 'upcoming' && 'border-line bg-graphite text-muted'
            )}
          >
            {state === 'done' ? <Icon icon={faCircleCheck} className="h-4 w-4" /> : step}
          </span>
        );
        return (
          <li key={label} className={cn('flex items-start', index < steps.length - 1 && 'flex-1')} aria-current={state === 'current' ? 'step' : undefined}>
            <div className="flex flex-col items-center gap-1.5 text-center">
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onSelect(step)}
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/50"
                  aria-label={`Go back to step ${step}: ${label}`}
                >
                  {circle}
                </button>
              ) : (
                circle
              )}
              <span
                className={cn(
                  'max-w-[76px] text-[11px] font-semibold leading-tight sm:max-w-none sm:text-xs',
                  state === 'current' ? 'text-softemerald' : 'text-muted'
                )}
              >
                {label}
              </span>
            </div>
            {index < steps.length - 1 ? (
              <span className="mx-1.5 mt-[18px] h-0.5 min-w-3 flex-1 rounded-full bg-line sm:mx-2.5" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-emerald transition-all duration-500"
                  style={{ width: step < current ? '100%' : '0%' }}
                />
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
