'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CheckCheck,
  ChevronDown,
  ClipboardList,
  FileText,
  HandHeart,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  PackageCheck,
  PlusCircle,
  QrCode,
  ScanLine,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Truck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import Logo from '@/components/ui/Logo';
import { apiFetch } from '@/utils/api';
import { cn } from '@/utils/cn';
import { initials, relativeTime } from '@/utils/format';
import { ROLE_LABEL } from '@/lib/constants';
import { gsap, useGSAP } from '@/components/anim/gsap';

const NAVIGATION = {
  donor: [
    { href: '/donor', label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: '/donor/donations/new', label: 'Add Food Donation', icon: PlusCircle, exact: true },
    { href: '/donor/donations', label: 'My Donations', icon: Package },
    { href: '/donor/requests', label: 'Incoming Requests', icon: Inbox, badge: 'requests', exact: true },
    { href: '/donor/pickups', label: 'Pickup Status', icon: QrCode, badge: 'pickups' },
    { href: '/donor/history', label: 'Donation History', icon: History },
    { href: '/donor/profile', label: 'Profile Settings', icon: Settings, exact: true },
    { href: '/donor/notifications', label: 'Notifications', icon: Bell, badge: 'notifications', exact: true },
  ],
  welfare: [
    { href: '/welfare', label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: '/welfare/browse', label: 'Browse Available Food', icon: BookOpen },
    { href: '/welfare/requests', label: 'My Requests', icon: ClipboardList, exact: true },
    { href: '/welfare/accepted', label: 'Accepted Donations', icon: HandHeart },
    { href: '/welfare/pickups', label: 'Pickup Management', icon: Truck, badge: 'pickups', exact: true },
    { href: '/welfare/verify', label: 'Pickup Verification', icon: ScanLine, exact: true },
    { href: '/welfare/distribution', label: 'Distribution History', icon: PackageCheck },
    { href: '/welfare/profile', label: 'Organization Profile', icon: Building2, exact: true },
    { href: '/welfare/notifications', label: 'Notifications', icon: Bell, badge: 'notifications', exact: true },
  ],
  admin: [
    { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: '/admin/donors', label: 'Donor Management', icon: Users, exact: true },
    { href: '/admin/organizations', label: 'Welfare Organizations', icon: Building2, exact: true },
    { href: '/admin/verifications', label: 'Organization Verification', icon: ShieldCheck, badge: 'verifications', exact: true },
    { href: '/admin/donations', label: 'Donation Management', icon: Package, exact: true },
    { href: '/admin/requests', label: 'Request Management', icon: ClipboardList, exact: true },
    { href: '/admin/pickups', label: 'Pickup Management', icon: Truck, exact: true },
    { href: '/admin/reports', label: 'Reports', icon: FileText, exact: true },
    { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, exact: true },
    { href: '/admin/ai-insights', label: 'AI Insights', icon: Sparkles, exact: true },
    { href: '/admin/notifications', label: 'Notifications', icon: Bell, badge: 'notifications', exact: true },
    { href: '/admin/activity', label: 'Activity Logs', icon: Activity, exact: true },
    { href: '/admin/settings', label: 'System Settings', icon: UserCog, exact: true },
  ],
};

const SEARCH_TARGET = {
  donor: '/donor/donations',
  welfare: '/welfare/browse',
  admin: '/admin/donations',
};

const PROFILE_LINK = {
  donor: '/donor/profile',
  welfare: '/welfare/profile',
  admin: '/admin/settings',
};

function itemMatches(item, pathname) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function useClickOutside(onOutside) {
  const ref = useRef(null);
  useEffect(() => {
    const handler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onOutside();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onOutside]);
  return ref;
}

export default function DashboardShell({ role, user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const shellRef = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [badges, setBadges] = useState({});
  const [announcement, setAnnouncement] = useState('');
  const [announcementHidden, setAnnouncementHidden] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const navItems = NAVIGATION[role] || [];

  const currentItem = useMemo(() => {
    const matches = navItems.filter((item) => itemMatches(item, pathname));
    matches.sort((a, b) => b.href.length - a.href.length);
    return matches[0] || null;
  }, [navItems, pathname]);

  const loadBadges = useCallback(async () => {
    try {
      const data = await apiFetch('/api/dashboard/badges');
      setBadges(data.badges || {});
      setUnread(data.badges?.notifications || 0);
      setAnnouncement(data.announcement || '');
    } catch {
      /* badges are non-critical */
    }
  }, []);

  useEffect(() => {
    loadBadges();
    const timer = setInterval(loadBadges, 45000);
    return () => clearInterval(timer);
  }, [loadBadges, pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const notifRef = useClickOutside(
    useCallback(() => setNotifOpen(false), [])
  );
  const profileRef = useClickOutside(
    useCallback(() => setProfileOpen(false), [])
  );

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.fb-sidebar-item', {
        x: -12,
        opacity: 0,
        duration: 0.38,
        stagger: 0.03,
        ease: 'power2.out',
      });
    },
    { scope: shellRef, dependencies: [role] }
  );

  async function openNotifications() {
    const next = !notifOpen;
    setNotifOpen(next);
    setProfileOpen(false);
    if (!next && unread > 0) loadBadges();
    if (next) {
      setNotifLoading(true);
      try {
        const data = await apiFetch('/api/notifications?limit=6');
        setNotifications(data.notifications || []);
        setUnread(data.unreadCount || 0);
      } catch {
        setNotifications([]);
      } finally {
        setNotifLoading(false);
      }
    }
  }

  async function handleNotificationClick(item) {
    setNotifOpen(false);
    if (!item.read) {
      try {
        await apiFetch(`/api/notifications/${item._id}/read`, { method: 'POST' });
        setUnread((n) => Math.max(0, n - 1));
      } catch {
        /* ignore */
      }
    }
    loadBadges();
    if (item.link) router.push(item.link);
  }

  async function markAllRead() {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications((items) => items.map((n) => ({ ...n, read: true })));
      setUnread(0);
      setBadges((b) => ({ ...b, notifications: 0 }));
    } catch {
      /* ignore */
    }
  }

  async function signOut() {
    setSigningOut(true);
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    router.replace('/login');
    router.refresh();
  }

  function submitSearch(event) {
    event.preventDefault();
    const q = search.trim();
    const target = SEARCH_TARGET[role] || '/';
    router.push(q ? `${target}?q=${encodeURIComponent(q)}` : target);
  }

  const initialsText = initials(user?.name || 'FB');
  const notifCount = Math.max(unread, badges.notifications || 0);

  return (
    <div ref={shellRef} className="min-h-screen bg-canvas">
      {/* Mobile overlay */}
      {mobileOpen ? (
        <div className="animate-backdrop fixed inset-0 z-40 bg-ink/45 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      ) : null}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-line bg-white transition-transform duration-300 lg:translate-x-0',
          mobileOpen ? 'translate-x-0 shadow-pop' : '-translate-x-full'
        )}
        aria-label="Dashboard navigation"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <Logo href={role === 'admin' ? '/admin' : role === 'welfare' ? '/welfare' : '/donor'} />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 text-muted hover:bg-canvas hover:text-ink lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pb-2 pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-forest">
            {ROLE_LABEL[role]} Portal
          </span>
        </div>

        <nav className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item === currentItem;
            const count = item.badge ? badges[item.badge] || 0 : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'fb-sidebar-item group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  active ? 'bg-forest text-white shadow-soft' : 'text-muted hover:bg-emerald-50/70 hover:text-forest'
                )}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={cn('h-[18px] w-[18px] shrink-0 transition', active ? 'text-mint' : 'text-muted group-hover:text-forest')} aria-hidden="true" />
                <span className="flex-1 truncate">{item.label}</span>
                {count > 0 ? (
                  <span
                    className={cn(
                      'num inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold',
                      active ? 'bg-white/20 text-white' : 'bg-emerald text-white'
                    )}
                  >
                    {count > 99 ? '99+' : count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 rounded-xl bg-canvas px-3 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint text-sm font-bold text-forest">
              {initialsText}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="rounded-lg p-2 text-muted transition hover:bg-white hover:text-danger disabled:opacity-50"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen flex-col lg:pl-[272px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden font-medium text-muted sm:inline">{ROLE_LABEL[role]}</span>
              <span className="hidden text-muted/50 sm:inline">/</span>
              <span className="truncate font-semibold text-ink">{currentItem?.label || 'Dashboard'}</span>
            </div>
          </div>

          <form onSubmit={submitSearch} className="relative hidden md:block" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={role === 'welfare' ? 'Search food…' : 'Search donations…'}
              className="h-10 w-56 rounded-xl border border-line bg-canvas/70 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-emerald focus:bg-white focus:ring-4 focus:ring-emerald/10 lg:w-64"
              aria-label="Search"
            />
          </form>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={openNotifications}
              className={cn(
                'relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink transition hover:border-emerald/40 hover:text-forest',
                notifOpen && 'border-emerald/50 bg-emerald-50'
              )}
              aria-label={`Notifications${notifCount ? `, ${notifCount} unread` : ''}`}
              aria-expanded={notifOpen}
            >
              <Bell className="h-[18px] w-[18px]" />
              {notifCount > 0 ? (
                <span className="num absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {notifCount > 9 ? '9+' : notifCount}
                </span>
              ) : null}
            </button>

            {notifOpen ? (
              <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] animate-pop overflow-hidden rounded-2xl border border-line bg-white shadow-pop">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <p className="text-sm font-bold text-ink">Notifications</p>
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={!unread}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald transition hover:text-forest disabled:opacity-40"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                </div>
                <div className="scrollbar-thin max-h-[360px] overflow-y-auto">
                  {notifLoading ? (
                    <div className="space-y-3 p-4">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-3 w-full" />
                      <div className="skeleton h-4 w-2/3" />
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <Bell className="mx-auto h-6 w-6 text-muted/60" />
                      <p className="mt-2 text-sm font-medium text-ink">No notifications yet</p>
                      <p className="mt-1 text-xs text-muted">Updates about requests, pickups and accounts appear here.</p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-line">
                      {notifications.map((item) => (
                        <li key={item._id}>
                          <button
                            type="button"
                            onClick={() => handleNotificationClick(item)}
                            className={cn('flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-canvas', !item.read && 'bg-emerald-50/50')}
                          >
                            <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', item.read ? 'bg-line' : 'bg-emerald')} aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-baseline justify-between gap-2">
                                <span className="truncate text-[13px] font-semibold text-ink">{item.title}</span>
                                <span className="shrink-0 text-[11px] text-muted">{relativeTime(item.createdAt)}</span>
                              </span>
                              <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">{item.message}</span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <Link
                  href={`/${role}/notifications`}
                  onClick={() => setNotifOpen(false)}
                  className="block border-t border-line bg-canvas/60 px-4 py-3 text-center text-[13px] font-semibold text-forest transition hover:bg-mint/50"
                >
                  View all notifications
                </Link>
              </div>
            ) : null}
          </div>

          {/* Profile menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-2.5 transition hover:border-emerald/40"
              aria-label="Account menu"
              aria-expanded={profileOpen}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-mint text-xs font-bold text-forest">{initialsText}</span>
              <span className="hidden max-w-[120px] truncate text-sm font-semibold text-ink sm:inline">{user?.name?.split(' ')[0]}</span>
              <ChevronDown className="h-4 w-4 text-muted" />
            </button>

            {profileOpen ? (
              <div className="absolute right-0 top-12 z-50 w-64 animate-pop overflow-hidden rounded-2xl border border-line bg-white shadow-pop">
                <div className="border-b border-line px-4 py-3">
                  <p className="truncate text-sm font-bold text-ink">{user?.name}</p>
                  <p className="truncate text-xs text-muted">{user?.email}</p>
                  {user?.emailVerified === false ? <p className="mt-1.5 rounded-md bg-[#FDF4DF] px-2 py-1 text-[11px] font-medium text-[#8A5A00]">Email not verified yet</p> : null}
                </div>
                <div className="p-1.5">
                  <Link
                    href={PROFILE_LINK[role] || '#'}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink transition hover:bg-canvas"
                  >
                    <Settings className="h-4 w-4 text-muted" />
                    {role === 'donor' ? 'Profile settings' : role === 'welfare' ? 'Organization profile' : 'System settings'}
                  </Link>
                  <button
                    type="button"
                    onClick={signOut}
                    disabled={signingOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger transition hover:bg-[#FDECEC] disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" />
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {announcement && !announcementHidden ? (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-mint/70 px-4 py-3 text-sm text-forest">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="flex-1 leading-relaxed">{announcement}</p>
              <button type="button" onClick={() => setAnnouncementHidden(true)} className="rounded-md p-1 hover:bg-white/60" aria-label="Dismiss announcement">
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}
          <div key={pathname} className="mx-auto w-full max-w-[1320px] animate-fadeUp">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
