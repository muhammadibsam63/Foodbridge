'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  faArrowRight,
  faHouse,
  faLock,
  faRightToBracket,
  faShieldHalved,
  faUserPlus,
} from '@fortawesome/free-solid-svg-icons';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { AuthCard, StatusMedallion, useAuthEntrance } from './authUi';

const REASONS = [
  {
    icon: faRightToBracket,
    title: 'You are signed out',
    text: 'Dashboards need a signed-in account. Sign in and you will be taken back to the page you wanted.',
  },
  {
    icon: faShieldHalved,
    title: 'Different account role',
    text: 'Donor, welfare and admin areas are separate. Sign in with the account that owns that area.',
  },
  {
    icon: faLock,
    title: 'Verification still pending',
    text: 'Welfare organizations can request food only after admin approval. Check your account status.',
  },
];

export default function UnauthorizedPanel({ next = '' }) {
  const rootRef = useRef(null);
  useAuthEntrance(rootRef);

  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '';
  const loginHref = safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : '/login';

  return (
    <div ref={rootRef}>
      <AuthCard className="p-6 sm:p-8">
        <div data-auth-animate>
          <StatusMedallion icon={faLock} tone="amber" />
          <p className="eyebrow mt-5">Access needed</p>
          <h1 className="mt-2 font-display text-[26px] font-extrabold leading-tight text-ink">
            You do not have access to this page
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            This area is protected so donor addresses and pickup details stay private. One of these is usually the
            reason:
          </p>

          <ul className="mt-6 space-y-3">
            {REASONS.map((reason) => (
              <li key={reason.title} className="flex items-start gap-3.5 rounded-2xl border border-line bg-canvas px-4 py-3.5">
                <span className="icon-tile h-10 w-10 rounded-xl">
                  <Icon icon={reason.icon} className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">{reason.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{reason.text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Button href={loginHref} className="h-12 flex-1 rounded-2xl">
              <Icon icon={faRightToBracket} className="h-4 w-4" />
              Sign in
            </Button>
            <Button href="/" variant="outline" className="h-12 flex-1 rounded-2xl">
              <Icon icon={faHouse} className="h-4 w-4" />
              Back to home
            </Button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] text-muted">
            <Link href="/account-status" className="inline-flex items-center gap-1.5 font-semibold text-emerald transition hover:text-softemerald">
              Check account status
              <Icon icon={faArrowRight} className="h-3 w-3" />
            </Link>
            <span className="text-muted/40" aria-hidden="true">
              ·
            </span>
            <Link href="/register" className="inline-flex items-center gap-1.5 font-semibold text-emerald transition hover:text-softemerald">
              <Icon icon={faUserPlus} className="h-3.5 w-3.5" />
              Create an account
            </Link>
          </div>
        </div>
      </AuthCard>
    </div>
  );
}
