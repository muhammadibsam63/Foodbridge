'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  faArrowRight,
  faBowlFood,
  faCircleCheck,
  faCircleInfo,
  faCircleXmark,
  faClock,
  faPen,
  faRightToBracket,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { apiFetch } from '@/utils/api';
import { ROLE_HOME } from '@/lib/constants';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { AuthCard, StatusMedallion, useAuthEntrance } from './authUi';

const STATES = {
  pending: {
    icon: faClock,
    tone: 'amber',
    badge: 'Verification pending',
    badgeTone: 'amber',
    title: 'Your organization is being reviewed',
    description:
      'A FoodBridge admin is checking your registration details. This protects donors and the people you serve. You can sign in and browse donations now — requesting food unlocks as soon as you are approved.',
    steps: [
      'Admin reviews your organization details',
      'You get approved, or asked to update something',
      'Approved organizations can request and collect food',
    ],
    primary: { href: '/welfare', label: 'Open my dashboard' },
    secondary: { href: '/welfare/profile', label: 'View organization profile' },
  },
  approved: {
    icon: faCircleCheck,
    tone: 'green',
    badge: 'Verified organization',
    badgeTone: 'green',
    title: 'Your organization is approved',
    description:
      'Welcome to the network. You can now browse available donations, send pickup requests, and collect food with one-time pickup codes. Donors will see your verified badge.',
    steps: [
      'Browse available food near your area',
      'Send a request with your collection plan',
      'Collect with the one-time pickup code',
    ],
    primary: { href: '/welfare/browse', label: 'Browse available food' },
    secondary: { href: '/welfare', label: 'Open my dashboard' },
  },
  rejected: {
    icon: faCircleXmark,
    tone: 'red',
    badge: 'Verification not approved',
    badgeTone: 'red',
    title: 'Your verification was not approved',
    description:
      'An admin could not approve your organization yet. Open your profile to read the admin note, fix the details, and resubmit — most applications are approved after a small correction.',
    steps: [
      'Read the admin note on your profile',
      'Update your details and documents',
      'Resubmit for another review',
    ],
    primary: { href: '/welfare/profile', label: 'Update and resubmit', icon: faPen },
    secondary: { href: '/contact', label: 'Contact support' },
  },
};

export default function AccountStatusPanel({ status = '' }) {
  const rootRef = useRef(null);
  const [user, setUser] = useState(undefined); // undefined = checking, null = signed out
  const meta = STATES[status] || null;

  useAuthEntrance(rootRef, [status]);

  useEffect(() => {
    if (meta) return undefined;
    let active = true;
    apiFetch('/api/auth/me')
      .then((data) => {
        if (active) setUser(data.user || null);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [meta]);

  if (!meta) {
    return (
      <div ref={rootRef}>
        <AuthCard className="p-6 sm:p-8">
          <div data-auth-animate>
            <StatusMedallion icon={faShieldHalved} tone="slate" />
            <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">
              Organization verification status
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Every welfare organization is reviewed by an admin before it can request food. Your live status —
              pending, approved, or not approved — is always shown on your dashboard and profile.
            </p>
            <ul className="mt-5 space-y-2.5">
              {Object.entries(STATES).map(([key, item]) => (
                <li key={key}>
                  <Link
                    href={`/account-status?status=${key}`}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-canvas px-4 py-3 transition hover:border-emerald/40 hover:bg-mint/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/40"
                  >
                    <Icon icon={item.icon} className="h-5 w-5 shrink-0 text-emerald" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-ink">{item.badge}</span>
                      <span className="block truncate text-[13px] text-muted">{item.title}</span>
                    </span>
                    <Icon icon={faArrowRight} className="h-4 w-4 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              {user === undefined ? (
                <Button disabled loading className="h-12 flex-1 rounded-2xl">
                  Checking your session…
                </Button>
              ) : user ? (
                <Button href={user.role === 'welfare' ? '/welfare/profile' : ROLE_HOME[user.role] || '/'} className="h-12 flex-1 rounded-2xl">
                  {user.role === 'welfare' ? 'See my live status' : 'Open my dashboard'}
                  <Icon icon={faArrowRight} className="h-4 w-4" />
                </Button>
              ) : (
                <Button href="/login?next=%2Fwelfare%2Fprofile" className="h-12 flex-1 rounded-2xl">
                  <Icon icon={faRightToBracket} className="h-4 w-4" />
                  Sign in to check
                </Button>
              )}
              <Button href="/register/welfare" variant="outline" className="h-12 flex-1 rounded-2xl">
                Register an organization
              </Button>
            </div>
            <p className="mt-5 flex items-start gap-2 text-[13px] leading-relaxed text-muted">
              <Icon icon={faCircleInfo} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
              <span>
                Sent to a page you cannot open?{' '}
                <Link href="/unauthorized" className="link">
                  See why that happens
                </Link>
                .
              </span>
            </p>
          </div>
        </AuthCard>
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      <AuthCard className="p-6 sm:p-8">
        <div data-auth-animate>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusMedallion icon={meta.icon} tone={meta.tone} />
            <Badge tone={meta.badgeTone} className="px-3 py-1 text-[12px]">
              {meta.badge}
            </Badge>
          </div>
          <h1 className="mt-5 font-display text-[26px] font-extrabold leading-tight text-ink">{meta.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{meta.description}</p>

          <ol className="mt-6 space-y-3">
            {meta.steps.map((stepText, index) => (
              <li key={stepText} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint text-[13px] font-bold text-softemerald">
                  {index + 1}
                </span>
                <span className="pt-0.5 text-sm font-medium text-ink/90">{stepText}</span>
              </li>
            ))}
          </ol>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Button href={meta.primary.href} className="h-12 flex-1 rounded-2xl">
              {meta.primary.icon ? <Icon icon={meta.primary.icon} className="h-4 w-4" /> : null}
              {meta.primary.label}
              {!meta.primary.icon ? <Icon icon={faArrowRight} className="h-4 w-4" /> : null}
            </Button>
            <Button href={meta.secondary.href} variant="outline" className="h-12 flex-1 rounded-2xl">
              {meta.secondary.label}
            </Button>
          </div>

          <p className="mt-5 flex items-start gap-2 text-[13px] leading-relaxed text-muted">
            <Icon icon={faBowlFood} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
            <span>
              Status shown here comes from your registration. Your dashboard always shows the latest decision.
            </span>
          </p>
        </div>
      </AuthCard>
    </div>
  );
}
