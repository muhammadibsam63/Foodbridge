'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  faArrowRight,
  faCircleInfo,
  faCircleNotch,
  faCrown,
  faEnvelope,
  faHandHoldingHeart,
  faKey,
  faLeaf,
  faLock,
  faPeopleGroup,
  faRightToBracket,
  faShieldHalved,
  faTruckFast,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import { loginSchema } from '@/lib/validation';
import { apiFetch } from '@/utils/api';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { AuthCard, ErrorBanner, PasswordField, TextField, useAuthEntrance } from './authUi';

// One-tap demo accounts (owner decision 2026-12-22): shown below Sign in,
// clicking a card fills the form and signs in automatically.
const DEMO_ACCOUNTS = [
  {
    role: 'admin',
    title: 'Admin',
    description: 'Full command center access',
    email: 'muhammadibsam321@gmail.com',
    password: 'ibsam321',
    icon: faCrown,
    badgeIcon: faShieldHalved,
    iconWrap: 'bg-gradient-to-br from-[#B8860B] via-[#E5A000] to-[#F2C94C] shadow-[0_10px_20px_-8px_rgba(229,160,0,0.8)]',
    ring: 'ring-[#E5A000]/60 border-[#E5A000]/60',
    hover: 'hover:border-[#E5A000]/50 hover:shadow-[0_18px_36px_-16px_rgba(229,160,0,0.55)]',
    chip: 'bg-[#FFF6E0] text-[#8A5A00]',
    arrow: 'text-[#B8860B]',
  },
  {
    role: 'donor',
    title: 'Donor',
    description: 'Shahzain · donate surplus food',
    email: 'donar@gmail.com',
    password: 'donor321',
    icon: faHandHoldingHeart,
    badgeIcon: faLeaf,
    iconWrap: 'bg-gradient-to-br from-forest via-emerald to-fresh shadow-[0_10px_20px_-8px_rgba(18,134,90,0.8)]',
    ring: 'ring-emerald/60 border-emerald/60',
    hover: 'hover:border-emerald/50 hover:shadow-[0_18px_36px_-16px_rgba(18,134,90,0.55)]',
    chip: 'bg-mint text-forest',
    arrow: 'text-emerald',
  },
  {
    role: 'welfare',
    title: 'Welfare Organization',
    description: 'Muhammad Ali · Al-Noor Community Kitchen',
    email: 'welfareorganization@gmail.com',
    password: 'welfareorganization321',
    icon: faPeopleGroup,
    badgeIcon: faHandHoldingHeart,
    iconWrap: 'bg-gradient-to-br from-[#0B6B4C] via-[#12865A] to-[#20A66A] shadow-[0_10px_20px_-8px_rgba(11,107,76,0.8)]',
    ring: 'ring-fresh/60 border-fresh/60',
    hover: 'hover:border-fresh/50 hover:shadow-[0_18px_36px_-16px_rgba(32,166,106,0.55)]',
    chip: 'bg-emerald-50 text-emerald-700',
    arrow: 'text-fresh',
  },
  {
    role: 'volunteer',
    title: 'Volunteer',
    description: 'Collect and deliver food to organizations',
    email: 'volunteer@foodbridge.pk',
    password: 'volunteer321',
    icon: faTruckFast,
    badgeIcon: faHandHoldingHeart,
    iconWrap: 'bg-gradient-to-br from-[#0F766E] via-[#0E9F6E] to-[#2FBF8F] shadow-[0_10px_20px_-8px_rgba(15,118,110,0.8)]',
    ring: 'ring-[#0E9F6E]/60 border-[#0E9F6E]/60',
    hover: 'hover:border-[#0E9F6E]/50 hover:shadow-[0_18px_36px_-16px_rgba(14,159,110,0.55)]',
    chip: 'bg-[#E6F7F1] text-[#0B5C4B]',
    arrow: 'text-[#0E9F6E]',
  },
];

const ROLE_AREAS = [
  { prefix: '/admin', label: 'admin dashboard' },
  { prefix: '/donor', label: 'donor dashboard' },
  { prefix: '/welfare', label: 'welfare organization dashboard' },
  { prefix: '/volunteer', label: 'volunteer dashboard' },
];

export default function LoginForm({ next = '' }) {
  const router = useRouter();
  const toast = useToast();
  const rootRef = useRef(null);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(true);
  const [selectedDemo, setSelectedDemo] = useState('');
  const [demoBusy, setDemoBusy] = useState(false);

  useAuthEntrance(rootRef);

  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '';
  const roleArea = ROLE_AREAS.find((area) => safeNext === area.prefix || safeNext.startsWith(`${area.prefix}/`));

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const busy = isSubmitting || checking || demoBusy;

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

  async function signInWithDemo(account) {
    if (busy) return;
    setFormError('');
    setSelectedDemo(account.role);
    setDemoBusy(true);
    // Visibly fill the inputs first so it is clear what is signing in.
    setValue('email', account.email, { shouldValidate: true });
    setValue('password', account.password, { shouldValidate: true });
    setShowPassword(true);
    await new Promise((resolve) => setTimeout(resolve, 550));
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email: account.email, password: account.password },
      });
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}`);
      router.replace(safeNext || data.redirectTo || '/');
      router.refresh();
    } catch (err) {
      setFormError(err.message);
      setSelectedDemo('');
      setDemoBusy(false);
    }
  }

  async function onSubmit(values) {
    if (busy) return;
    setFormError('');
    try {
      const data = await apiFetch('/api/auth/login', { method: 'POST', body: values });
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}`);
      router.replace(safeNext || data.redirectTo || '/');
      router.refresh();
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
              placeholder="Enter your registered email address or username"
              icon={faEnvelope}
              disabled={busy}
              error={errors.email?.message}
              {...register('email')}
            />

            <PasswordField
              id="login-password"
              label="Password"
              autoComplete="current-password"
              placeholder="Enter your password"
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

            <div className="flex items-center gap-3 pt-1" aria-hidden="true">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent via-line to-line" />
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Icon icon={faWandMagicSparkles} className="h-3.5 w-3.5 text-emerald" />
                or try a demo
              </span>
              <span className="h-px flex-1 bg-gradient-to-l from-transparent via-line to-line" />
            </div>

            <div>
              <h2 className="flex items-center justify-center gap-2 text-center font-display text-[15px] font-extrabold tracking-tight text-ink">
                <Icon icon={faShieldHalved} className="h-4 w-4 text-emerald" />
                Demo Accounts — tap to sign in
              </h2>
              <p className="mt-1 text-center text-xs text-muted">
                One tap fills the form and opens that dashboard.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((account) => {
                  const selected = selectedDemo === account.role;
                  return (
                    <button
                      key={account.role}
                      type="button"
                      onClick={() => signInWithDemo(account)}
                      disabled={busy}
                      aria-busy={selected && demoBusy}
                      aria-label={`Sign in as demo ${account.title}`}
                      className={`group relative h-full w-full overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-white to-soft/70 p-3.5 text-left transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/60 disabled:cursor-not-allowed disabled:opacity-70 ${account.hover} ${selected ? `ring-2 ${account.ring}` : ''}`}
                    >
                      <span
                        className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full bg-mint/50 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span className="relative flex items-start gap-3">
                        <span className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${account.iconWrap}`}>
                          {selected && demoBusy ? (
                            <Icon icon={faCircleNotch} className="h-5 w-5 animate-spin" />
                          ) : (
                            <Icon icon={account.icon} className="h-5 w-5" />
                          )}
                          <span className="absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-white bg-forest text-white" style={{ height: 18, width: 18 }}>
                            <Icon icon={account.badgeIcon} className="h-2 w-2" />
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-extrabold tracking-tight text-ink">
                              {account.title}
                            </span>
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${account.chip}`}>
                              <Icon icon={faShieldHalved} className="h-2.5 w-2.5" />
                              Demo
                            </span>
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">{account.description}</span>
                          <span className="mt-2 flex items-center gap-1.5 font-mono text-[11.5px] leading-snug text-ink/80">
                            <Icon icon={faEnvelope} className="h-3 w-3 shrink-0 text-emerald" />
                            <span className="break-all">{account.email}</span>
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 font-mono text-[11.5px] leading-snug text-muted">
                            <Icon icon={faKey} className="h-3 w-3 shrink-0 text-emerald" />
                            <span className="break-all">{account.password}</span>
                          </span>
                        </span>
                        <span className={`mt-1 shrink-0 transition-transform duration-300 group-hover:translate-x-1 ${account.arrow}`}>
                          {selected && demoBusy ? (
                            <Icon icon={faCircleNotch} className="h-4 w-4 animate-spin" />
                          ) : (
                            <Icon icon={faArrowRight} className="h-4 w-4" />
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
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
        <span className="text-muted/40" aria-hidden="true">
          ·
        </span>
        <Link href="/register/volunteer" className="font-medium text-ink transition hover:text-forest">
          Volunteer with us
        </Link>
      </div>
    </div>
  );
}
