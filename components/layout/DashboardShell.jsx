'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  faBarcode,
  faBars,
  faBell,
  faBookOpen,
  faBoxOpen,
  faBuilding,
  faBullhorn,
  faChartColumn,
  faCheckDouble,
  faChevronDown,
  faChevronRight,
  faCirclePlus,
  faClipboardCheck,
  faClipboardList,
  faClockRotateLeft,
  faFileLines,
  faFlask,
  faGaugeHigh,
  faGear,
  faHandHoldingHeart,
  faHouse,
  faInbox,
  faMagnifyingGlass,
  faBoxesStacked,
  faPeopleCarryBox,
  faQrcode,
  faScaleBalanced,
  faRightFromBracket,
  faShieldHalved,
  faTruckFast,
  faUserPen,
  faUsers,
  faWandMagicSparkles,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Logo from '@/components/ui/Logo';
import { useToast } from '@/components/ui/Toast';
import { apiFetch } from '@/utils/api';
import { cn } from '@/utils/cn';
import { initials, relativeTime } from '@/utils/format';
import { ROLE_LABEL as BASE_ROLE_LABEL } from '@/lib/constants';
import { isPublicDemoMode } from '@/lib/demoMode';

const ROLE_LABEL = { volunteer: 'Volunteer', ...BASE_ROLE_LABEL };

/* Distinct identity per dashboard, one cohesive shell:
   donor = contribution (gold), welfare = discovery (emerald),
   volunteer = delivery (amber), admin = operations (ivory). */
const ROLE_IDENTITY = {
  donor: { tagline: 'Contribution', dot: 'bg-[#7BD8A8]' },
  welfare: { tagline: 'Discovery', dot: 'bg-[#7BD8A8]' },
  volunteer: { tagline: 'Delivery', dot: 'bg-[#F5C45E]' },
  admin: { tagline: 'Operations', dot: 'bg-[#7BD8A8]' },
};
import { gsap, useGSAP } from '@/components/anim/gsap';

// Shell contract (unchanged): <DashboardShell role="donor|welfare|admin" user={user}>{children}</DashboardShell>
// Nav definitions, badge keys and API endpoints below are the existing ones.
const NAVIGATION = {
  donor: [
    {
      group: 'Main',
      items: [
        { href: '/donor', label: 'Overview', icon: faGaugeHigh, exact: true },
        { href: '/donor/donations/new', label: 'Add Food Donation', icon: faCirclePlus, exact: true },
        { href: '/donor/donations', label: 'My Donations', icon: faBoxOpen },
      ],
    },
    {
      group: 'Activity',
      items: [
        { href: '/donor/requests', label: 'Incoming Requests', icon: faInbox, badge: 'requests', exact: true },
        { href: '/donor/pickups', label: 'Pickup Status', icon: faQrcode, badge: 'pickups' },
        { href: '/donor/history', label: 'Donation History', icon: faClockRotateLeft },
      ],
    },
    {
      group: 'Account',
      items: [
        { href: '/donor/profile', label: 'Edit Profile', icon: faUserPen, exact: true },
        { href: '/donor/notifications', label: 'Notifications', icon: faBell, badge: 'notifications', exact: true },
      ],
    },
  ],
  welfare: [
    {
      group: 'Main',
      items: [
        { href: '/welfare', label: 'Overview', icon: faGaugeHigh, exact: true },
        { href: '/welfare/browse', label: 'Browse Available Food', icon: faBookOpen },
        { href: '/welfare/requests', label: 'My Requests', icon: faClipboardList, exact: true },
        { href: '/welfare/accepted', label: 'Accepted Donations', icon: faHandHoldingHeart },
      ],
    },
    {
      group: 'Pickups',
      items: [
        { href: '/welfare/pickups', label: 'Pickup Management', icon: faTruckFast, badge: 'pickups', exact: true },
        { href: '/welfare/verify', label: 'Pickup Verification', icon: faBarcode, exact: true },
        { href: '/welfare/distribution', label: 'Distribution History', icon: faClipboardCheck },
      ],
    },
    {
      group: 'Account',
      items: [
        { href: '/welfare/profile', label: 'Edit Profile', icon: faUserPen, exact: true },
        { href: '/welfare/notifications', label: 'Notifications', icon: faBell, badge: 'notifications', exact: true },
      ],
    },
  ],
  volunteer: [
    {
      group: 'Main',
      items: [
        { href: '/volunteer', label: 'Overview', icon: faGaugeHigh, exact: true },
        { href: '/volunteer/tasks', label: 'My Tasks', icon: faTruckFast, badge: 'tasks', exact: true },
        { href: '/volunteer/history', label: 'Delivery History', icon: faClockRotateLeft, exact: true },
      ],
    },
    {
      group: 'Account',
      items: [
        { href: '/volunteer/profile', label: 'Edit Profile', icon: faUserPen, exact: true },
        { href: '/volunteer/notifications', label: 'Notifications', icon: faBell, badge: 'notifications', exact: true },
      ],
    },
  ],
  admin: [
    {
      group: 'Overview',
      items: [{ href: '/admin', label: 'Overview', icon: faGaugeHigh, exact: true }],
    },
    {
      group: 'Management',
      items: [
        { href: '/admin/donors', label: 'Donor Management', icon: faUsers, exact: true },
        { href: '/admin/organizations', label: 'Welfare Organizations', icon: faBuilding, exact: true },
        { href: '/admin/verifications', label: 'Organization Verification', icon: faShieldHalved, badge: 'verifications', exact: true },
        { href: '/admin/donations', label: 'Donation Management', icon: faBoxOpen, exact: true },
        { href: '/admin/requests', label: 'Request Management', icon: faClipboardList, exact: true },
        { href: '/admin/pickups', label: 'Pickup Management', icon: faTruckFast, exact: true },
        { href: '/admin/volunteers', label: 'Volunteer Management', icon: faPeopleCarryBox, badge: 'volunteers', exact: true },
        { href: '/admin/distributions', label: 'Distributions', icon: faBoxesStacked, exact: true },
      ],
    },
    {
      group: 'Insights',
      items: [
        { href: '/admin/reconciliation', label: 'Reconciliation', icon: faScaleBalanced, exact: true },
        { href: '/admin/reports', label: 'Reports', icon: faFileLines, exact: true },
        { href: '/admin/analytics', label: 'Analytics', icon: faChartColumn, exact: true },
        { href: '/admin/ai-insights', label: 'AI Insights', icon: faWandMagicSparkles, exact: true },
      ],
    },
    {
      group: 'System',
      items: [
        { href: '/admin/notifications', label: 'Notifications', icon: faBell, badge: 'notifications', exact: true },
        { href: '/admin/activity', label: 'Activity Logs', icon: faClockRotateLeft, exact: true },
        { href: '/admin/profile', label: 'Edit Profile', icon: faUserPen, exact: true },
        { href: '/admin/settings', label: 'System Settings', icon: faGear, exact: true },
        // Demo Controls appears only in the demo environment; /admin/demo
        // itself stays reachable by URL and explains how to enable demo mode.
        ...(isPublicDemoMode()
          ? [{ href: '/admin/demo', label: 'Demo Controls', icon: faFlask, exact: true }]
          : []),
      ],
    },
  ],
};

const SEARCH_TARGET = {
  donor: '/donor/donations',
  welfare: '/welfare/browse',
  admin: '/admin/donations',
  volunteer: '/volunteer/tasks',
};

const PROFILE_LINK = {
  donor: '/donor/profile',
  welfare: '/welfare/profile',
  admin: '/admin/profile',
  volunteer: '/volunteer/profile',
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
  const toast = useToast();
  const shellRef = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [badges, setBadges] = useState({});
  const [announcement, setAnnouncement] = useState('');
  const [announcementHidden, setAnnouncementHidden] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifError, setNotifError] = useState('');
  const [unread, setUnread] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [search, setSearch] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const navGroups = useMemo(() => NAVIGATION[role] || [], [role]);
  const navItems = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);

  const currentItem = useMemo(() => {
    const matches = navItems.filter((item) => itemMatches(item, pathname));
    matches.sort((a, b) => b.href.length - a.href.length);
    return matches[0] || null;
  }, [navItems, pathname]);

  const currentGroup = useMemo(
    () => navGroups.find((g) => g.items.some((item) => item === currentItem))?.group || ROLE_LABEL[role] || 'Dashboard',
    [navGroups, currentItem, role]
  );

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
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const notifRef = useClickOutside(useCallback(() => setNotifOpen(false), []));
  const profileRef = useClickOutside(useCallback(() => setProfileOpen(false), []));

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.fb-sidebar-item', {
        x: -14,
        opacity: 0,
        duration: 0.4,
        stagger: 0.028,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: shellRef, dependencies: [role] }
  );

  async function openNotifications() {
    const next = !notifOpen;
    setNotifOpen(next);
    setProfileOpen(false);
    if (!next && unread > 0) loadBadges();
    if (next) loadNotifications();
  }

  async function loadNotifications() {
      setNotifLoading(true);
      setNotifError('');
      try {
        const data = await apiFetch('/api/notifications?limit=6');
        setNotifications(data.notifications || []);
        setUnread(data.unreadCount || 0);
      } catch (err) {
        setNotifications([]);
        setNotifError(err.message || 'Could not load notifications.');
      } finally {
        setNotifLoading(false);
      }
  }

  async function handleNotificationClick(item) {
    setNotifOpen(false);
    if (!item.read) {
      try {
        await apiFetch(`/api/notifications/${item._id}/read`, { method: 'POST' });
        setUnread((n) => Math.max(0, n - 1));
      } catch {
        /* navigation still works */
      }
    }
    loadBadges();
    if (item.link) router.push(item.link);
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications((items) => items.map((n) => ({ ...n, read: true })));
      setUnread(0);
      setBadges((b) => ({ ...b, notifications: 0 }));
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error('Could not update notifications', err.message);
    } finally {
      setMarkingAll(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      /* session cookie is cleared server-side on next request regardless */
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
  const homeHref = `/${role}`;
  const identity = ROLE_IDENTITY[role] || ROLE_IDENTITY.admin;

  return (
    <div ref={shellRef} className="min-h-screen bg-canvas">
      {/* Mobile overlay */}
      {mobileOpen ? (
        <div className="animate-backdrop fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      ) : null}

      {/* Sidebar — deep forest */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[284px] max-w-[86vw] flex-col overflow-hidden bg-[linear-gradient(180deg,#064A35_0%,#04382A_55%,#03291E_100%)] text-white shadow-pop transition-transform duration-300 lg:translate-x-0 lg:shadow-none',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Dashboard navigation"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#20A66A]/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[#12865A]/25 blur-3xl" aria-hidden="true" />

        <div className="relative flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
          <Logo href={homeHref} variant="light" markClassName="h-9 w-9 shrink-0" />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 text-emerald-100/80 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <Icon icon={faXmark} className="h-5 w-5" />
          </button>
        </div>

        <div className="relative px-5 pb-1 pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-50">
            <span className={cn('h-1.5 w-1.5 rounded-full', identity.dot)} aria-hidden="true" />
            {ROLE_LABEL[role]} · {identity.tagline}
          </span>
        </div>

        <nav className="fb-sidebar-scroll relative flex-1 overflow-y-auto px-3 py-3">
          {navGroups.map((group) => (
            <div key={group.group} className="mb-4 last:mb-1">
              <p className="px-3.5 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100/50">{group.group}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = item === currentItem;
                  const count = item.badge ? badges[item.badge] || 0 : 0;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      data-active={active ? 'true' : 'false'}
                      className="dash-nav-link fb-sidebar-item group"
                      aria-current={active ? 'page' : undefined}
                    >
                      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition', active ? 'bg-[#12865A] text-white shadow-[0_6px_16px_-6px_rgba(18,134,90,0.9)]' : 'bg-white/[0.07] text-emerald-100/70 group-hover:bg-white/[0.14] group-hover:text-white')}>
                        <Icon icon={item.icon} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {count > 0 ? (
                        <span
                          className={cn(
                            'num inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold',
                            active ? 'bg-[#12865A] text-white' : 'bg-[#F5C45E] text-[#04382A]'
                          )}
                        >
                          {count > 99 ? '99+' : count}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="relative border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-2xl border border-white/12 bg-white/[0.07] px-3 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#20A66A,#075C42)] text-sm font-extrabold text-white ring-2 ring-white/20">
              {initialsText}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold leading-snug text-white">{user?.name}</p>
              <p className="break-all text-[11px] leading-snug text-emerald-100/65">{user?.email}</p>
            </div>
            <Link
              href={PROFILE_LINK[role] || '#'}
              className="shrink-0 rounded-lg p-2 text-emerald-100/75 transition hover:bg-white/10 hover:text-white"
              aria-label="Edit profile"
              title="Edit profile"
            >
              <Icon icon={faUserPen} className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="shrink-0 rounded-lg p-2 text-emerald-100/75 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              aria-label="Sign out"
              title="Sign out"
            >
              <Icon icon={faRightFromBracket} className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-[284px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2.5 border-b border-line bg-[#FAFCF9] px-4 sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-graphite text-ink transition hover:border-emerald/40 hover:text-softemerald lg:hidden"
            aria-label="Open navigation"
          >
            <Icon icon={faBars} className="h-[18px] w-[18px]" />
          </button>

          <div className="min-w-0 flex-1">
            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-[11px] font-medium text-muted sm:flex">
              <Link href={homeHref} className="inline-flex items-center gap-1 transition hover:text-softemerald">
                <Icon icon={faHouse} className="h-3 w-3" />
                {ROLE_LABEL[role]}
              </Link>
              <Icon icon={faChevronRight} className="h-2.5 w-2.5 text-muted/50" />
              <span>{currentGroup}</span>
            </nav>
            <p className="truncate font-display text-[17px] font-extrabold leading-tight tracking-tight text-ink sm:text-lg">
              {currentItem?.label || 'Dashboard'}
            </p>
          </div>

          <form onSubmit={submitSearch} className="relative hidden shrink-0 md:block" role="search">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              <Icon icon={faMagnifyingGlass} className="h-4 w-4" />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={role === 'welfare' ? 'Search food…' : role === 'volunteer' ? 'Search tasks…' : 'Search donations…'}
              className="h-10 w-52 rounded-xl border border-line bg-canvas/70 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-emerald focus:bg-charcoal focus:ring-4 focus:ring-emerald/10 xl:w-64"
              aria-label="Search"
            />
          </form>

          {/* Notifications */}
          <div className="relative shrink-0" ref={notifRef}>
            <button
              type="button"
              onClick={openNotifications}
              className={cn(
                'relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-graphite text-ink transition hover:border-emerald/40 hover:text-softemerald',
                notifOpen && 'border-emerald/50 bg-emerald-50 text-softemerald'
              )}
              aria-label={`Notifications${notifCount ? `, ${notifCount} unread` : ''}`}
              aria-expanded={notifOpen}
            >
              <Icon icon={faBell} className="h-[18px] w-[18px]" />
              {notifCount > 0 ? (
                <span className="num absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {notifCount > 9 ? '9+' : notifCount}
                </span>
              ) : null}
            </button>

            {notifOpen ? (
              <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] animate-pop overflow-hidden rounded-2xl border border-line bg-graphite shadow-pop">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <p className="font-display text-sm font-bold text-ink">Notifications</p>
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={!unread || markingAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald transition hover:text-softemerald disabled:opacity-40"
                  >
                    <Icon icon={faCheckDouble} className="h-3.5 w-3.5" />
                    {markingAll ? 'Updating…' : 'Mark all read'}
                  </button>
                </div>
                <div className="scrollbar-thin max-h-[360px] overflow-y-auto">
                  {notifLoading ? (
                    <div className="space-y-3 p-4" aria-label="Loading notifications">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-3 w-full" />
                      <div className="skeleton h-4 w-2/3" />
                    </div>
                  ) : notifError ? (
                    <div className="px-4 py-8 text-center">
                      <p className="text-sm font-medium text-danger">{notifError}</p>
                      <button type="button" onClick={loadNotifications} className="mt-2 text-xs font-semibold text-emerald hover:text-softemerald">
                        Try again
                      </button>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-mint text-softemerald">
                        <Icon icon={faBell} className="h-5 w-5" />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-ink">No notifications yet</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">Updates about requests, pickups and accounts appear here.</p>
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
                            <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', item.read ? 'bg-line' : 'bg-fresh')} aria-hidden="true" />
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
                  className="block border-t border-line bg-canvas/60 px-4 py-3 text-center text-[13px] font-semibold text-softemerald transition hover:bg-mint/60"
                >
                  View all notifications
                </Link>
              </div>
            ) : null}
          </div>

          {/* Profile menu */}
          <div className="relative shrink-0" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-graphite py-1.5 pl-1.5 pr-2.5 transition hover:border-emerald/40"
              aria-label="Account menu"
              aria-expanded={profileOpen}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-mint text-xs font-bold text-softemerald">{initialsText}</span>
              <span className="hidden max-w-[120px] truncate text-sm font-semibold text-ink sm:inline">{user?.name?.split(' ')[0]}</span>
              <Icon icon={faChevronDown} className="h-3.5 w-3.5 text-muted" />
            </button>

            {profileOpen ? (
              <div className="absolute right-0 top-12 z-50 w-64 max-w-[calc(100vw-2rem)] animate-pop overflow-hidden rounded-2xl border border-line bg-graphite shadow-pop">
                <div className="border-b border-line bg-soft/60 px-4 py-3">
                  <p className="truncate text-sm font-bold text-ink">{user?.name}</p>
                  <p className="break-all text-[11px] leading-snug text-emerald-100/65">{user?.email}</p>
                  <p className="mt-1.5 inline-flex rounded-full bg-mint px-2 py-0.5 text-[11px] font-bold text-softemerald">{ROLE_LABEL[role]}</p>
                  {user?.emailVerified === false ? (
                    <p className="mt-1.5 rounded-md bg-[#FBF3E2] px-2 py-1 text-[11px] font-medium text-[#96690F]">Email not verified yet</p>
                  ) : null}
                </div>
                <div className="p-1.5">
                  <Link
                    href={PROFILE_LINK[role] || '#'}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-softemerald transition hover:bg-mint/60"
                  >
                    <Icon icon={faUserPen} className="h-4 w-4 text-emerald" />
                    Edit Profile
                  </Link>
                  {role === 'admin' ? (
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink transition hover:bg-canvas"
                    >
                      <Icon icon={faGear} className="h-4 w-4 text-muted" />
                      System settings
                    </Link>
                  ) : null}
                  <Link
                    href={`/${role}/notifications`}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink transition hover:bg-canvas"
                  >
                    <Icon icon={faBell} className="h-4 w-4 text-muted" />
                    Notifications
                    {notifCount > 0 ? (
                      <span className="num ml-auto rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{notifCount}</span>
                    ) : null}
                  </Link>
                  <button
                    type="button"
                    onClick={signOut}
                    disabled={signingOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger transition hover:bg-[#FBEAE7] disabled:opacity-50"
                  >
                    <Icon icon={faRightFromBracket} className="h-4 w-4" />
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {announcement && !announcementHidden ? (
            <div className="mx-auto mb-5 flex w-full max-w-[1320px] items-start gap-3 rounded-2xl border border-emerald-100 bg-mint/70 px-4 py-3 text-sm text-softemerald">
              <Icon icon={faBullhorn} className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="min-w-0 flex-1 leading-relaxed">{announcement}</p>
              <button
                type="button"
                onClick={() => setAnnouncementHidden(true)}
                className="shrink-0 rounded-md p-1 transition hover:bg-charcoal/60"
                aria-label="Dismiss announcement"
              >
                <Icon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>
          ) : null}
          <div key={pathname} className="mx-auto w-full min-w-0 max-w-[1320px] animate-fadeUp">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
