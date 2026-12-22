'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  HeartHandshake,
  Leaf,
  Loader2,
  Lock,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { loginSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

const DEMO_ACCOUNTS = [
  {
    role: 'admin',
    label: 'Admin',
    description: 'Full platform control & verification',
    email: 'admin@foodbridge.local',
    password: 'Admin-19bfe50c!',
    icon: ShieldCheck,
    iconClasses: 'bg-forest text-mint shadow-[0_8px_20px_-8px_rgba(7,91,57,0.7)]',
    hoverClasses: 'hover:border-forest/40 hover:shadow-[0_16px_36px_-18px_rgba(7,91,57,0.45)]',
  },
  {
    role: 'donor',
    label: 'Donor',
    description: 'List surplus food & approve requests',
    email: 'donor@foodbridge.local',
    password: 'Donor-5857c594!',
    icon: HeartHandshake,
    iconClasses: 'bg-emerald text-white shadow-[0_8px_20px_-8px_rgba(19,138,82,0.8)]',
    hoverClasses: 'hover:border-emerald/50 hover:shadow-[0_16px_36px_-18px_rgba(19,138,82,0.5)]',
  },
  {
    role: 'welfare',
    label: 'Welfare Organization',
    description: 'Request food & manage pickups',
    email: 'welfare@foodbridge.local',
    password: 'Welfare-f057d3fc!',
    icon: Building2,
    iconClasses: 'bg-[#E5A000] text-white shadow-[0_8px_20px_-8px_rgba(229,160,0,0.8)]',
    hoverClasses: 'hover:border-[#E5A000]/60 hover:shadow-[0_16px_36px_-18px_rgba(229,160,0,0.55)]',
  },
];

export default function LoginForm({ next = '' }) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(true);
  const [demoLoading, setDemoLoading] = useState('');
  const [selectedDemo, setSelectedDemo] = useState('');

  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const busy = isSubmitting || checking || Boolean(demoLoading);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.user) {
          router.replace(safeNext || data.home || '/');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router, safeNext]);

  async function signIn(values) {
    const data = await apiFetch('/api/auth/login', { method: 'POST', body: values });
    toast.success(`Welcome back, ${data.user.name.split(' ')[0]}`);
    router.replace(safeNext || data.redirectTo || '/');
    router.refresh();
  }

  async function onSubmit(values) {
    setFormError('');
    setSelectedDemo('');
    try {
      await signIn(values);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleDemoSignIn(account) {
    if (busy) return;
    setFormError('');
    setSelectedDemo(account.role);
    setDemoLoading(account.role);
    setShowPassword(true);
    setValue('email', account.email, { shouldDirty: true, shouldValidate: true });
    setValue('password', account.password, { shouldDirty: true, shouldValidate: true });

    // Brief pause so the filled email and password are clearly visible
    // before the automatic sign-in begins.
    await new Promise((resolve) => setTimeout(resolve, 550));

    try {
      await signIn({ email: account.email, password: account.password });
    } catch (err) {
      setFormError(err.message);
      setDemoLoading('');
      setSelectedDemo('');
    }
  }

  return (
    <div className="animate-fadeUp">
      <div className="text-center sm:text-left">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald/20 bg-mint/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-forest">
          <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
          Karachi food rescue network
        </span>
        <h1 className="mt-4 font-display text-[34px] font-extrabold leading-[1.08] tracking-tight text-ink sm:text-[40px]">
          Welcome back to{' '}
          <span className="bg-gradient-to-r from-forest via-emerald to-[#2FBF7F] bg-clip-text text-transparent">
            FoodBridge
          </span>
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-[15px] leading-relaxed text-muted sm:mx-0">
          Sign in to rescue surplus food, manage donations and feed hope across Karachi.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="relative mt-7 overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-lift sm:p-8"
        noValidate
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-forest via-emerald to-[#E5A000]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-44 w-44 rounded-full bg-mint/60 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative space-y-5">
          {formError ? (
            <div
              className="flex items-start gap-2.5 rounded-2xl border border-[#F7CCCC] bg-[#FDECEC] px-4 py-3 text-sm font-medium text-[#B42E2E]"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <p>{formError}</p>
            </div>
          ) : null}

          <div>
            <label htmlFor="login-email" className="field-label">
              Email address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                disabled={busy}
                {...register('email')}
                className={`field-input h-[52px] rounded-2xl pl-11 pr-4 text-[15px] ${errors.email ? 'field-input-error' : ''}`}
                aria-invalid={!!errors.email}
              />
            </div>
            {errors.email ? <p className="field-error">{errors.email.message}</p> : null}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="login-password" className="field-label mb-0">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-[13px] font-semibold text-emerald transition hover:text-forest hover:underline hover:underline-offset-4"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Your password"
                disabled={busy}
                {...register('password')}
                className={`field-input h-[52px] rounded-2xl pl-11 pr-12 text-[15px] ${errors.password ? 'field-input-error' : ''}`}
                aria-invalid={!!errors.password}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl p-2.5 text-muted transition hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/40"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
              </button>
            </div>
            {errors.password ? <p className="field-error">{errors.password.message}</p> : null}
          </div>

          <Button
            type="submit"
            loading={isSubmitting || checking || Boolean(demoLoading)}
            disabled={busy}
            className="h-[54px] w-full rounded-2xl bg-gradient-to-r from-forest to-emerald text-base font-bold shadow-[0_14px_30px_-12px_rgba(7,91,57,0.65)] transition hover:from-forest-800 hover:to-emerald-700 hover:shadow-[0_18px_36px_-12px_rgba(7,91,57,0.7)]"
            size="lg"
          >
            {!busy ? <LogIn className="h-5 w-5" aria-hidden="true" /> : null}
            {checking
              ? 'Checking session…'
              : demoLoading
                ? 'Signing in…'
                : isSubmitting
                  ? 'Signing in…'
                  : 'Sign in'}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-muted">
            <LockKeyhole className="h-3.5 w-3.5 text-emerald" aria-hidden="true" />
            Secure sign-in · Protected session
          </p>

          <div className="flex items-center gap-3 pt-1" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">or try a demo</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <section aria-labelledby="demo-accounts-heading">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="demo-accounts-heading" className="font-display text-[17px] font-extrabold text-ink">
                  Demo Accounts
                </h2>
                <p className="mt-0.5 text-[13px] text-muted">Tap any card — it fills the form and signs you in.</p>
              </div>
              <span className="shrink-0 rounded-full bg-mint px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-forest">
                One tap
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {DEMO_ACCOUNTS.map((account) => {
                const Icon = account.icon;
                const isLoading = demoLoading === account.role;
                const isSelected = selectedDemo === account.role;
                return (
                  <button
                    key={account.role}
                    type="button"
                    onClick={() => handleDemoSignIn(account)}
                    disabled={busy}
                    aria-label={`Sign in as ${account.label} demo account`}
                    aria-busy={isLoading}
                    className={`group flex w-full items-center gap-3 rounded-2xl border bg-gradient-to-br from-white to-canvas p-3.5 text-left transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald/25 active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:gap-4 sm:p-[18px] ${account.hoverClasses} ${
                      isSelected ? 'border-emerald ring-4 ring-emerald/15' : 'border-line'
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 sm:h-12 sm:w-12 items-center justify-center rounded-2xl transition duration-200 group-hover:scale-105 ${account.iconClasses}`}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-display text-[15px] font-extrabold leading-tight text-ink">
                          {account.label}
                        </span>
                        <span className="hidden text-xs text-muted min-[420px]:inline">{account.description}</span>
                      </span>
                      <span className="mt-1.5 block truncate font-mono text-[11.5px] font-semibold tracking-[-0.02em] min-[420px]:text-[12.5px] leading-snug text-forest">
                        {account.email}
                      </span>
                      <span className="block truncate font-mono text-[11.5px] leading-snug tracking-[-0.02em] text-muted min-[420px]:text-[12.5px]">
                        {account.password}
                      </span>
                    </span>

                    <span
                      className={`flex h-8 w-8 shrink-0 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition duration-200 ${
                        isLoading
                          ? 'border-emerald bg-emerald text-white'
                          : 'border-line bg-white text-muted group-hover:border-emerald group-hover:bg-emerald group-hover:text-white'
                      }`}
                      aria-hidden="true"
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </form>

      <div className="mt-6 text-center text-sm text-muted">
        New to FoodBridge?{' '}
        <Link href="/register" className="link">
          Create an account
        </Link>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] text-muted">
        <Link href="/register/donor" className="font-medium text-ink transition hover:text-forest">
          Register as a donor
        </Link>
        <span className="text-muted/40">·</span>
        <Link href="/register/welfare" className="font-medium text-ink transition hover:text-forest">
          Register an organization
        </Link>
      </div>
    </div>
  );
}
