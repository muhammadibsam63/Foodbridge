'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  faArrowRight,
  faBars,
  faChartLine,
  faCircleInfo,
  faEnvelope,
  faGaugeHigh,
  faHouse,
  faListCheck,
  faShieldHalved,
  faUtensils,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Logo from '@/components/ui/Logo';
import Button from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { ROLE_HOME, ROLE_LABEL } from '@/lib/constants';
import { ProminentInstallButton } from '@/components/pwa/InstallApp';

const LINKS = [
  { href: '/', label: 'Home', icon: faHouse },
  { href: '/about', label: 'About', icon: faCircleInfo },
  { href: '/how-it-works', label: 'How It Works', icon: faListCheck },
  { href: '/available-food', label: 'Available Food', icon: faUtensils },
  { href: '/impact', label: 'Impact', icon: faChartLine },
  { href: '/transparency', label: 'Transparency', icon: faShieldHalved },
  { href: '/contact', label: 'Contact', icon: faEnvelope },
];

export default function PublicNavbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Mobile menu always closes when the route changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Auth-aware actions: signed-in visitors get a dashboard shortcut instead of Login / Get Started.
  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active) setUser(data.user || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));
  const solid = scrolled || open;

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300',
        solid
          ? 'border-b border-line bg-obsidian/92 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl'
          : 'border-b border-transparent bg-obsidian/60 backdrop-blur-md'
      )}
    >
      <div
        className={cn(
          'container-x flex items-center justify-between gap-3 transition-[height] duration-300 sm:gap-4',
          scrolled ? 'h-16' : 'h-[76px]'
        )}
      >
        <Logo markClassName="h-10 w-10" />

        <nav className="hidden items-center gap-0.5 xl:gap-1 lg:flex" aria-label="Main navigation">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              data-active={isActive(link.href) ? 'true' : undefined}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className="nav-link whitespace-nowrap"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <ProminentInstallButton variant="navbar" />
          {!loaded ? (
            <span className="flex items-center gap-2" aria-hidden="true">
              <span className="skeleton h-9 w-16 rounded-xl" />
              <span className="skeleton h-9 w-28 rounded-xl" />
            </span>
          ) : user ? (
            <>
              <span className="hidden items-center gap-2 rounded-full border border-line bg-charcoal py-1 pl-1 pr-3 text-xs font-semibold text-cream xl:inline-flex">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold text-[11px] font-bold text-obsidian">
                  {(user.name || ROLE_LABEL[user.role] || 'F').trim().charAt(0).toUpperCase()}
                </span>
                {ROLE_LABEL[user.role] || 'Signed in'}
              </span>
              <Button href={ROLE_HOME[user.role] || '/'} size="sm" className="shadow-soft">
                <Icon icon={faGaugeHigh} className="h-4 w-4" />
                My Dashboard
              </Button>
            </>
          ) : (
            <>
              <Button href="/login" variant="ghost" size="sm">
                Login
              </Button>
              <Button href="/register" size="sm" className="shadow-soft">
                Get Started
                <Icon icon={faArrowRight} className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <ProminentInstallButton variant="mobileHeader" />
          <button
          type="button"
          className={cn(
            'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-ink transition active:scale-95 lg:hidden',
            open ? 'border-gold bg-gold text-obsidian' : 'border-line bg-graphite text-ivory hover:border-gold/50 hover:text-gold'
          )}
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="public-mobile-menu"
        >
          <span className={cn('transition-transform duration-300', open && 'rotate-90')}>
            <Icon icon={open ? faXmark : faBars} className="h-5 w-5" />
          </span>
          </button>
        </div>
      </div>

      {/* Mobile menu: animated panel, staggered links, closes on route change / Escape */}
      <div
        id="public-mobile-menu"
        aria-hidden={!open}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-300 ease-out lg:hidden',
          open ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          <div className="container-x pb-5 pt-1">
            <nav
              className="overflow-hidden rounded-3xl border border-line bg-graphite p-2.5 shadow-pop"
              aria-label="Mobile navigation"
            >
              <ul className="grid gap-1">
                {LINKS.map((link, index) => {
                  const active = isActive(link.href);
                  return (
                    <li
                      key={link.href}
                      className={cn('transition-all duration-300', open ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0')}
                      style={{ transitionDelay: open ? `${index * 45}ms` : '0ms' }}
                    >
                      <Link
                        href={link.href}
                        tabIndex={open ? 0 : -1}
                        onClick={() => setOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'group flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-semibold transition active:scale-[0.99]',
                          active ? 'bg-charcoal text-gold' : 'text-cream hover:bg-charcoal'
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition',
                            active ? 'bg-gold text-obsidian' : 'bg-charcoal text-gold'
                          )}
                        >
                          <Icon icon={link.icon} className="h-4 w-4" />
                        </span>
                        <span className="flex-1">{link.label}</span>
                        <Icon
                          icon={faArrowRight}
                          className={cn(
                            'h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5',
                            active ? 'text-emerald' : 'text-muted/60'
                          )}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-2.5 border-t border-line px-1.5 pb-1.5 pt-4">
                <ProminentInstallButton variant="mobileMenu" className="mb-2.5" onNavigate={() => setOpen(false)} />
                {loaded && user ? (
                  <Button href={ROLE_HOME[user.role] || '/'} className="w-full" tabIndex={open ? 0 : -1}>
                    <Icon icon={faGaugeHigh} className="h-4 w-4" />
                    My Dashboard
                  </Button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button href="/login" variant="outline" tabIndex={open ? 0 : -1}>
                      Login
                    </Button>
                    <Button href="/register" tabIndex={open ? 0 : -1}>
                      Get Started
                    </Button>
                  </div>
                )}
                <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-muted">
                  <Icon icon={faShieldHalved} className="h-3.5 w-3.5 text-emerald" />
                  Verified organizations only · Free for donors and organizations
                </p>
              </div>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
