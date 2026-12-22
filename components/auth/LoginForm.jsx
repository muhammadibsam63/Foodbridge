'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  faArrowRight,
  faCircleInfo,
  faEnvelope,
  faLeaf,
  faLock,
  faRightToBracket,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { loginSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { AuthCard, ErrorBanner, PasswordField, TextField, useAuthEntrance } from './authUi';

const ROLE_AREAS = [
  { prefix: '/admin', label: 'admin dashboard' },
  { prefix: '/donor', label: 'donor dashboard' },
  { prefix: '/welfare', label: 'welfare organization dashboard' },
];

export default function LoginForm({ next = '' }) {
  const router = useRouter();
  const toast = useToast();
  const rootRef = useRef(null);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(true);

  useAuthEntrance(rootRef);

  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '';
  const roleArea = ROLE_AREAS.find((area) => safeNext === area.prefix || safeNext.startsWith(`${area.prefix}/`));

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const busy = isSubmitting || checking;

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
    if (busy) return;
    setFormError('');
    setSelectedDemo('');
    try {
      await signIn(values);
    } catch (err) {
      setFormError(err.message);
    }
  }

  return (
    <div ref={rootRef}>
      <div data-auth-animate className="text-center sm:text-left">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald/20 bg-mint/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-forest">
          <Icon icon={faLeaf} className="h-3.5 w-3.5" />
          Karachi food rescue network
        </span>
        <h1 className="mt-4 font-display text-[34px] font-extrabold leading-[1.08] tracking-tight text-ink sm:text-[40px]">
          Welcome back to{' '}
          <span className="bg-gradient-to-r from-forest via-emerald to-fresh bg-clip-text text-transparent">
            FoodBridge
          </span>
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-[15px] leading-relaxed text-muted sm:mx-0">
          Sign in to rescue surplus food, manage donations and feed hope across Karachi.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7">
        <AuthCard className="sm:p-8">
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-44 w-44 rounded-full bg-mint/60 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative space-y-5">
            <ErrorBanner message={formError} />

            {roleArea && !formError ? (
              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-forest">
                <Icon icon={faCircleInfo} className="mt-0.5 h-[18px] w-[18px] shrink-0" />
                <p>
                  Sign in to open your {roleArea.label}. You will go straight there after signing in.
                </p>
              </div>
            ) : null}

            <TextField
              id="login-email"
              label="Email or username"
              type="text"
              autoComplete="username"
              placeholder="you@example.com or username"
              icon={faEnvelope}
              disabled={busy}
              error={errors.email?.message}
              {...register('email')}
            />

            <PasswordField
              id="login-password"
              label="Password"
              autoComplete="current-password"
              placeholder="Your password"
              icon={faLock}
              disabled={busy}
              show={showPassword}
              onToggleShow={() => setShowPassword((v) => !v)}
              error={errors.password?.message}
              labelAction={
                <Link
                  href="/forgot-password"
                  className="text-[13px] font-semibold text-emerald transition hover:text-forest hover:underline hover:underline-offset-4"
                >
                  Forgot password?
                </Link>
              }
              {...register('password')}
            />

            <Button
              type="submit"
              loading={busy}
              disabled={busy}
              aria-busy={busy}
              className="h-[54px] w-full rounded-2xl bg-gradient-to-r from-forest to-emerald text-base font-bold shadow-[0_14px_30px_-12px_rgba(7,92,66,0.65)] transition hover:from-forest-800 hover:to-emerald-700 hover:shadow-[0_18px_36px_-12px_rgba(7,92,66,0.7)]"
              size="lg"
            >
              {!busy ? <Icon icon={faRightToBracket} className="h-5 w-5" /> : null}
              {checking ? 'Checking session…' : busy ? 'Signing in…' : 'Sign in'}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-muted">
              <Icon icon={faLock} className="h-3.5 w-3.5 text-emerald" />
              Secure sign-in · Protected session
            </p>

          </div>
        </AuthCard>
      </form>

      <div data-auth-animate className="mt-6 text-center text-sm text-muted">
        New to FoodBridge?{' '}
        <Link href="/register" className="link">
          Create an account
        </Link>
      </div>
      <div
        data-auth-animate
        className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] text-muted"
      >
        <Link href="/register/donor" className="font-medium text-ink transition hover:text-forest">
          Register as a donor
        </Link>
        <span className="text-muted/40" aria-hidden="true">
          ·
        </span>
        <Link href="/register/welfare" className="font-medium text-ink transition hover:text-forest">
          Register an organization
        </Link>
      </div>
    </div>
  );
}
