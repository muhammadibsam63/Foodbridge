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
import { isPublicDemoMode } from '@/lib/demoMode';
import { DEMO_PASSWORD, DEMO_ROLE_ACCOUNTS } from '@/components/demo/demoAccounts';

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
    gradient: 'bg-gradient-to-br from-[#03291E] via-[#05402E] to-[#075C42]',
    cardShadow: 'shadow-[0_14px_34px_-18px_rgba(7,92,66,0.35)] hover:shadow-[0_26px_48px_-20px_rgba(18,134,90,0.5)] hover:border-[#12865A]/45',
    iconWrap: 'border-white/40 text-white',
    chip: 'border-[#BFE6D2] bg-[#E8F7EF] text-[#075C42]',
    arrow: 'text-white',
    accentLine: 'via-[#20A66A]',
  },
  {
    role: 'donor',
    title: 'Donor',
    description: 'Shahzain · donate surplus food',
    email: 'donar@gmail.com',
    password: 'donor321',
    icon: faHandHoldingHeart,
    gradient: 'bg-gradient-to-br from-[#0B6B47] via-[#12865A] to-[#20A66A]',
    cardShadow: 'shadow-[0_14px_34px_-18px_rgba(7,92,66,0.35)] hover:shadow-[0_26px_48px_-20px_rgba(18,134,90,0.5)] hover:border-[#12865A]/45',
    iconWrap: 'border-white/40 text-white',
    chip: 'border-[#BFE6D2] bg-[#E8F7EF] text-[#075C42]',
    arrow: 'text-white',
    accentLine: 'via-[#20A66A]',
  },
  {
    role: 'welfare',
    title: 'Welfare Organization',
    description: 'Muhammad Ali · Al-Noor Community Kitchen',
    email: 'welfareorganization@gmail.com',
    password: 'welfareorganization321',
    icon: faPeopleGroup,
    gradient: 'bg-gradient-to-br from-[#065F46] via-[#0B7A6E] to-[#0D9488]',
    cardShadow: 'shadow-[0_14px_34px_-18px_rgba(7,92,66,0.35)] hover:shadow-[0_26px_48px_-20px_rgba(18,134,90,0.5)] hover:border-[#12865A]/45',
    iconWrap: 'border-white/40 text-white',
    chip: 'border-[#BFE6D2] bg-[#E8F7EF] text-[#075C42]',
    arrow: 'text-white',
    accentLine: 'via-[#20A66A]',
  },
  {
    role: 'volunteer',
    title: 'Volunteer',
    description: 'Collect and deliver food to organizations',
    email: 'volunteer@foodbridge.pk',
    password: 'volunteer321',
    icon: faTruckFast,
    gradient: 'bg-gradient-to-br from-[#166534] via-[#3E7C1F] to-[#65A30D]',
    cardShadow: 'shadow-[0_14px_34px_-18px_rgba(7,92,66,0.35)] hover:shadow-[0_26px_48px_-20px_rgba(18,134,90,0.5)] hover:border-[#12865A]/45',
    iconWrap: 'border-white/40 text-white',
    chip: 'border-[#BFE6D2] bg-[#E8F7EF] text-[#075C42]',
    arrow: 'text-white',
    accentLine: 'via-[#20A66A]',
  },
];

// In the demo environment (NEXT_PUBLIC_DEMO_MODE=true) the same cards point
// at the isolated demo accounts instead of the production demo accounts.
// Card styling is reused per role; only identity fields change. When demo
// mode is off, production cards above are used exactly as before.
const DEMO_ENVIRONMENT = isPublicDemoMode();
const DEMO_ENV_ACCOUNTS = DEMO_ROLE_ACCOUNTS.map((demo) => {
  const style = DEMO_ACCOUNTS.find((account) => account.role === demo.role) || {};
  return {
    ...style,
    role: demo.role,
    title: demo.title,
    description: demo.description,
    email: demo.email,
    password: DEMO_PASSWORD,
  };
});
const LOGIN_DEMO_ACCOUNTS = DEMO_ENVIRONMENT ? DEMO_ENV_ACCOUNTS : DEMO_ACCOUNTS;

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
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFE6D2] bg-gradient-to-r from-[#E8F7EF] to-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B6B47] shadow-soft">
          <Icon icon={faLeaf} className="h-3.5 w-3.5" />
          Karachi food rescue network
        </span>
        <h1 className="mt-4 font-display text-[36px] font-extrabold leading-[1.06] tracking-tight text-ink sm:text-[40px]">
          Welcome back to{' '}
          <span className="bg-gradient-to-r from-[#075C42] via-[#12865A] to-[#20A66A] bg-clip-text text-transparent">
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
              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-softemerald">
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
                  className="text-[13px] font-semibold text-emerald transition hover:text-softemerald hover:underline hover:underline-offset-4"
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
              className="h-[54px] w-full rounded-2xl text-base font-bold"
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

            <div
              className="relative overflow-hidden rounded-[26px] border border-[#BFE6D2] bg-[linear-gradient(160deg,#FFFFFF_0%,#F7FCF8_48%,#EEF7F0_100%)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_20px_44px_-26px_rgba(7,92,66,0.45)] sm:p-5"
              aria-label="Demo accounts"
            >
              <span
                className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#20A66A]/15 blur-3xl"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute -bottom-20 -left-16 h-40 w-40 rounded-full bg-[#075C42]/10 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative">
                <h2 className="flex items-center justify-center gap-2.5 text-center font-display text-[15px] font-extrabold tracking-tight text-ink">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#075C42] to-[#20A66A] text-white shadow-[0_10px_20px_-8px_rgba(7,92,66,0.7)]">
                    <Icon icon={faShieldHalved} className="h-4 w-4" />
                  </span>
                  {DEMO_ENVIRONMENT ? 'Demo Environment — tap a role to sign in' : 'Demo Accounts — tap to sign in'}
                </h2>
                <p className="mt-1.5 text-center text-xs text-muted">
                  {DEMO_ENVIRONMENT
                    ? 'Presentation accounts on isolated demo data. Real production data is not affected.'
                    : 'One tap fills the form and opens that dashboard.'}
                </p>
                <div className="mt-4 grid auto-rows-fr gap-3.5 sm:grid-cols-2">
                  {LOGIN_DEMO_ACCOUNTS.map((account) => {
                    const selected = selectedDemo === account.role;
                    return (
                      <button
                        key={account.role}
                        type="button"
                        onClick={() => signInWithDemo(account)}
                        disabled={busy}
                        aria-busy={selected && demoBusy}
                        aria-label={`Sign in as demo ${account.title}`}
                        className={`group relative flex h-full w-full flex-col overflow-hidden rounded-[22px] border border-[#DCEEE3] bg-[linear-gradient(165deg,#FFFFFF_0%,#FCFEFC_55%,#F4FBF6_100%)] p-4 text-left text-ink transition-all duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#075C42] focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${account.cardShadow} ${selected ? 'border-[#12865A]/60 ring-[3px] ring-[#12865A]/25 disabled:opacity-100' : 'disabled:opacity-60'}`}
                      >
                        <span
                          className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent to-transparent ${account.accentLine}`}
                          aria-hidden="true"
                        />
                        <span
                          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#E8F7EF] blur-2xl transition-colors duration-300 group-hover:bg-[#D8F1E3]"
                          aria-hidden="true"
                        />
                        <span
                          className="pointer-events-none absolute -bottom-14 -right-8 h-32 w-32 rounded-full border border-[#E2F0E7]"
                          aria-hidden="true"
                        />
                        <span
                          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#12865A]/[0.07] to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[320%] motion-reduce:hidden"
                          aria-hidden="true"
                        />
                        <span className="relative flex flex-1 flex-col">
                          <span className="flex items-start justify-between gap-3">
                            <span
                              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_14px_24px_-12px_rgba(7,92,66,0.55)] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 ${account.gradient} ${account.iconWrap}`}
                            >
                              {selected && demoBusy ? (
                                <Icon icon={faCircleNotch} className="h-6 w-6 animate-spin" />
                              ) : (
                                <Icon icon={account.icon} className="h-6 w-6" />
                              )}
                            </span>
                            <span className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.14em] backdrop-blur ${account.chip}`}
                              >
                                <Icon icon={faShieldHalved} className="h-2.5 w-2.5" />
                                Demo
                              </span>
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#12865A] to-[#075C42] shadow-[0_10px_20px_-8px_rgba(7,92,66,0.65)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:scale-105 ${account.arrow}`}
                              >
                                {selected && demoBusy ? (
                                  <Icon icon={faCircleNotch} className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Icon icon={faArrowRight} className="h-4 w-4" />
                                )}
                              </span>
                            </span>
                          </span>
                          <span className="mt-4 block font-display text-[17px] font-extrabold leading-tight tracking-tight text-ink">
                            {account.title}
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-muted">
                            {selected && demoBusy ? 'Signing in, please wait…' : account.description}
                          </span>
                          <span className="mt-auto block pt-4">
                            <span className="block space-y-1.5 rounded-2xl border border-[#E2F0E7] bg-[#F2FAF5] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                              <span className="flex items-center gap-2">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-[#12865A] shadow-[0_2px_6px_-2px_rgba(7,92,66,0.35)]">
                                  <Icon icon={faEnvelope} className="h-3 w-3" />
                                </span>
                                <span className="min-w-0 whitespace-nowrap text-[11px] font-semibold leading-snug tracking-[-0.01em] text-ink max-[360px]:whitespace-normal max-[360px]:break-all">
                                  {account.email}
                                </span>
                              </span>
                              <span className="flex items-center gap-2">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-[#12865A] shadow-[0_2px_6px_-2px_rgba(7,92,66,0.35)]">
                                  <Icon icon={faKey} className="h-3 w-3" />
                                </span>
                                <span className="min-w-0 whitespace-nowrap text-[11px] font-semibold leading-snug tracking-[-0.01em] text-ink/70 max-[360px]:whitespace-normal max-[360px]:break-all">
                                  {account.password}
                                </span>
                              </span>
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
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
        <Link href="/register/donor" className="font-medium text-ink transition hover:text-softemerald">
          Register as a donor
        </Link>
        <span className="text-muted/40" aria-hidden="true">
          ·
        </span>
        <Link href="/register/welfare" className="font-medium text-ink transition hover:text-softemerald">
          Register an organization
        </Link>
        <span className="text-muted/40" aria-hidden="true">
          ·
        </span>
        <Link href="/register/volunteer" className="font-medium text-ink transition hover:text-softemerald">
          Volunteer with us
        </Link>
      </div>
    </div>
  );
}
