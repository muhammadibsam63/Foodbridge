'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import {
  faArrowRight,
  faBolt,
  faCircleCheck,
  faDownload,
  faMobileScreenButton,
  faPlus,
  faShareFromSquare,
  faShieldHalved,
  faSquarePlus,
  faWifi,
} from '@fortawesome/free-solid-svg-icons';
import { faAndroid, faApple, faChrome, faEdge, faSafari, faWindows } from '@fortawesome/free-brands-svg-icons';
import Icon from '@/components/ui/Icon';
import Modal from '@/components/ui/Modal';
import { cn } from '@/utils/cn';

function detectPlatform() {
  if (typeof window === 'undefined') return 'unknown';
  const ua = window.navigator.userAgent || '';
  const isIPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (/iPhone|iPod/.test(ua) || isIPad) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Windows/.test(ua)) return 'windows';
  if (/Macintosh|Mac OS X/.test(ua)) return 'macos';
  return 'desktop';
}

function isStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

export function useInstallState() {
  const [platform, setPlatform] = useState('unknown');
  const [installed, setInstalled] = useState(false);
  const [promptEvent, setPromptEvent] = useState(null);
  const [apkAvailable, setApkAvailable] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(isStandalone());
    if (window.__fbInstallPrompt) setPromptEvent(window.__fbInstallPrompt);

    const onPrompt = (event) => {
      event.preventDefault();
      window.__fbInstallPrompt = event;
      setPromptEvent(event);
    };
    const onInstalled = () => {
      window.__fbInstallPrompt = null;
      setPromptEvent(null);
      setInstalled(true);
    };
    const media = window.matchMedia?.('(display-mode: standalone)');
    const onMedia = () => setInstalled(isStandalone());

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    media?.addEventListener?.('change', onMedia);

    // Only ever show the APK download if the file really exists.
    let cancelled = false;
    if (!window.__fbApkCheck) {
      window.__fbApkCheck = fetch('/downloads/foodbridge.apk', { method: 'HEAD' })
        .then((res) => res.ok)
        .catch(() => false);
    }
    window.__fbApkCheck.then((ok) => {
      if (!cancelled && ok) setApkAvailable(true);
    });

    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      media?.removeEventListener?.('change', onMedia);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    const event = promptEvent || window.__fbInstallPrompt;
    if (!event) return 'unavailable';
    event.prompt();
    const choice = await event.userChoice.catch(() => null);
    window.__fbInstallPrompt = null;
    setPromptEvent(null);
    if (choice?.outcome === 'accepted') setInstalled(true);
    return choice?.outcome || 'dismissed';
  }, [promptEvent]);

  return { platform, installed, canPrompt: Boolean(promptEvent), promptInstall, apkAvailable };
}

export function IosInstallModal({ open, onClose }) {
  const steps = [
    { icon: faSafari, title: 'Open FoodBridge in Safari', text: 'Use the Safari browser on your iPhone or iPad.' },
    { icon: faShareFromSquare, title: 'Tap Share', text: 'Tap the Share icon in the Safari toolbar.' },
    { icon: faSquarePlus, title: 'Select Add to Home Screen', text: 'Scroll down in the share sheet and choose it.' },
    { icon: faPlus, title: 'Tap Add', text: 'FoodBridge will appear on your home screen like an app.' },
  ];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Install FoodBridge on iPhone / iPad"
      description="Apple does not allow one-tap web installs, but adding FoodBridge takes a few seconds:"
      size="sm"
    >
      <ol className="space-y-4 px-6 py-5">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mint text-softemerald ring-1 ring-emerald-100">
              <Icon icon={step.icon} className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-bold text-ink">
                {index + 1}. {step.title}
              </span>
              <span className="mt-0.5 block text-sm leading-relaxed text-muted">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}

/* Compact install button for the footer. */
export function InstallButton({ className }) {
  const { platform, installed, canPrompt, promptInstall } = useInstallState();
  const [iosOpen, setIosOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (installed) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-2.5 rounded-2xl border border-gold/30 bg-mint/10 px-5 py-3.5 text-sm font-bold text-emerald-50',
          className
        )}
      >
        <Icon icon={faCircleCheck} className="h-5 w-5" />
        App Installed
      </span>
    );
  }

  const onClick = async () => {
    if (platform === 'ios') {
      setIosOpen(true);
      return;
    }
    if (canPrompt) {
      setBusy(true);
      await promptInstall();
      setBusy(false);
      return;
    }
    document.getElementById('install-app')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!document.getElementById('install-app')) window.location.href = '/#install-app';
  };

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className={cn(
          'group inline-flex items-center gap-2.5 rounded-2xl border border-white/20 bg-white/[0.06] px-5 py-3.5 text-sm font-bold text-white transition duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
          className
        )}
      >
        <Icon icon={faMobileScreenButton} className="h-5 w-5 text-emerald-50" />
        {busy ? 'Opening install…' : 'Install App'}
      </button>
      <IosInstallModal open={iosOpen} onClose={() => setIosOpen(false)} />
    </>
  );
}

/* Helpful options when the browser install prompt is unavailable. */
export function InstallOptionsModal({ open, onClose, platform }) {
  const browserSteps =
    platform === 'android'
      ? 'In Chrome, open the menu (⋮) and tap “Install app” or “Add to Home screen”.'
      : 'In Chrome or Edge, click the install icon in the address bar, or open the browser menu and choose “Install FoodBridge”.';
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Install FoodBridge"
      description="Get the full-screen FoodBridge app on your device — same account, same live donations."
      size="sm"
    >
      <div className="space-y-3 px-6 py-5">
        {platform !== 'ios' ? (
          <a
            href="/downloads/foodbridge.apk"
            download="foodbridge.apk"
            className="flex items-center gap-3.5 rounded-2xl bg-gold px-5 py-4 text-left text-obsidian transition hover:bg-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <Icon icon={faAndroid} className="h-6 w-6 shrink-0 text-white" />
            <span>
              <span className="block text-sm font-bold">Download Android APK</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-white/85">
                Direct install for Android phones and tablets. Allow “install unknown apps” if asked.
              </span>
            </span>
            <Icon icon={faArrowRight} className="ml-auto h-4 w-4 shrink-0" />
          </a>
        ) : null}
        <div className="flex items-start gap-3.5 rounded-2xl border border-line bg-soft px-5 py-4">
          <Icon icon={platform === 'ios' ? faApple : faChrome} className="mt-0.5 h-5 w-5 shrink-0 text-softemerald" />
          <span>
            <span className="block text-sm font-bold text-ink">
              {platform === 'ios' ? 'Add to Home Screen' : 'Install from your browser'}
            </span>
            <span className="mt-0.5 block text-sm leading-relaxed text-muted">
              {platform === 'ios'
                ? 'In Safari, tap Share, choose “Add to Home Screen”, then tap Add.'
                : browserSteps}
            </span>
          </span>
        </div>
        <p className="flex items-center gap-2 text-xs font-medium text-muted">
          <Icon icon={faShieldHalved} className="h-3.5 w-3.5 text-emerald" />
          Free to install · No app store needed · Private data is never cached
        </p>
      </div>
    </Modal>
  );
}

/*
 * Always-visible Install App button (navbar / mobile menu / hero).
 * Never hidden, never dead: native prompt when available, iOS guidance on
 * Apple devices, otherwise an options modal with the APK + instructions.
 */
export function ProminentInstallButton({ variant = 'navbar', className, onNavigate }) {
  const { platform, installed, canPrompt, promptInstall } = useInstallState();
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const styles = {
    navbar:
      'h-10 gap-2 rounded-xl border border-gold/50 bg-[#E8F7EF] px-3.5 text-[13px] font-bold text-gold shadow-soft hover:bg-gold hover:text-obsidian xl:px-4 xl:text-sm',
    mobileHeader:
      'h-11 gap-1.5 rounded-xl border border-gold/50 bg-[#E8F7EF] px-3 text-[13px] font-bold text-gold shadow-soft hover:bg-gold hover:text-obsidian',
    mobileMenu:
      'w-full justify-center gap-2.5 rounded-2xl bg-gold px-5 py-3.5 text-[15px] font-bold text-obsidian shadow-gold hover:bg-gold-soft',
    hero:
      'h-[56px] justify-center gap-2 whitespace-nowrap rounded-full border border-gold/60 bg-[#E8F7EF] px-6 text-sm font-extrabold text-gold shadow-soft transition duration-300 hover:-translate-y-0.5 hover:bg-gold hover:text-obsidian hover:shadow-gold',
  };

  if (installed) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center',
          variant === 'hero'
            ? 'h-[56px] justify-center gap-2 whitespace-nowrap rounded-full border border-emeralddeep/60 bg-[#E8F7EF] px-6 text-sm font-extrabold text-[#0B6B47] shadow-soft'
            : styles[variant],
          className
        )}
      >
        <Icon icon={faCircleCheck} className="h-4 w-4" />
        App Installed
      </span>
    );
  }

  const onClick = async () => {
    if (canPrompt && platform !== 'ios') {
      setBusy(true);
      const outcome = await promptInstall();
      setBusy(false);
      if (outcome === 'accepted') onNavigate?.();
      return;
    }
    setModalOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        aria-label="Install the FoodBridge app"
        className={cn(
          'group inline-flex shrink-0 items-center transition duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald focus-visible:ring-offset-2 disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
          styles[variant],
          className
        )}
      >
        <Icon
          icon={faMobileScreenButton}
          className={cn('h-4 w-4 transition-transform duration-300 group-hover:scale-110', 'text-emerald')}
        />
        {busy ? 'Opening…' : 'Install App'}
        {variant === 'hero' ? <Icon icon={faDownload} className="h-3.5 w-3.5 text-emerald" /> : null}
      </button>
      <InstallOptionsModal open={modalOpen} onClose={() => setModalOpen(false)} platform={platform} />
    </>
  );
}

/* Android APK download — rendered only when the APK file really exists. */
export function ApkDownloadButton({ className }) {
  const { platform, apkAvailable } = useInstallState();
  if (!apkAvailable || platform === 'ios') return null;
  return (
    <a
      href="/downloads/foodbridge.apk"
      download="foodbridge.apk"
      className={cn(
        'group inline-flex items-center justify-center gap-2.5 rounded-2xl border border-white/20 bg-white/[0.06] px-5 py-3.5 text-sm font-bold text-white transition duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className
      )}
    >
      <Icon icon={faAndroid} className="h-5 w-5 text-emerald-50" />
      Download Android APK
    </a>
  );
}

const PLATFORM_CHIPS = [
  { icon: faAndroid, label: 'Android' },
  { icon: faApple, label: 'iPhone & iPad' },
  { icon: faWindows, label: 'Windows' },
  { icon: faApple, label: 'macOS' },
  { icon: faChrome, label: 'Chrome' },
  { icon: faEdge, label: 'Edge' },
];

/* Premium homepage Install App section with device-adaptive actions. */
export function InstallSection() {
  const { platform, installed, canPrompt, promptInstall, apkAvailable } = useInstallState();
  const [iosOpen, setIosOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const onPrimary = async () => {
    if (platform === 'ios') {
      setIosOpen(true);
      return;
    }
    if (canPrompt) {
      setBusy(true);
      const outcome = await promptInstall();
      setBusy(false);
      setMessage(
        outcome === 'accepted'
          ? 'FoodBridge is being installed. Look for it on your home screen or desktop.'
          : 'Install was dismissed. You can install any time from this section.'
      );
      return;
    }
    setMessage(
      platform === 'android'
        ? 'In Chrome, open the menu (⋮) and tap “Install app” or “Add to Home screen”.'
        : 'In Chrome or Edge, click the install icon in the address bar, or open the browser menu and choose “Install FoodBridge”.'
    );
  };

  const primaryLabel = installed
    ? 'App Installed'
    : platform === 'ios'
      ? 'Add to Home Screen'
      : canPrompt
        ? 'Install FoodBridge'
        : 'How to install';

  return (
    <section id="install-app" className="section scroll-mt-24 bg-canvas">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[2rem] border border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 px-6 py-12 shadow-pop sm:px-10 lg:px-14 lg:py-16">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(18,134,90,0.28),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(18,134,90,0.22),transparent_50%),linear-gradient(135deg,rgba(32,166,106,0.25)_0%,transparent_60%,rgba(4,56,42,0.6)_100%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-25 [mask-image:linear-gradient(180deg,black,transparent_80%)]"
            style={{
              backgroundImage: 'radial-gradient(rgba(244,240,231,0.16) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
            aria-hidden="true"
          />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.25fr_0.75fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-50">
                <Icon icon={faMobileScreenButton} className="h-3.5 w-3.5" />
                FoodBridge App
              </p>
              <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                Install FoodBridge on your device
              </h2>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-emerald-50/80">
                Good food deserves a better destination. Install FoodBridge for a full-screen app experience on
                Android, iPhone, iPad, Windows and macOS — same account, same live donations, no app store needed.
              </p>

              <ul className="mt-6 flex flex-wrap gap-2" aria-label="Supported platforms">
                {PLATFORM_CHIPS.map((chip) => (
                  <li
                    key={chip.label}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-emerald-50/90"
                  >
                    <Icon icon={chip.icon} className="h-3.5 w-3.5 text-emerald-50" />
                    {chip.label}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {installed ? (
                  <span className="inline-flex items-center gap-2.5 rounded-2xl bg-mint px-6 py-3.5 text-sm font-bold text-ivory">
                    <Icon icon={faCircleCheck} className="h-5 w-5" />
                    App Installed
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onPrimary}
                    disabled={busy}
                    className="group inline-flex items-center gap-2.5 rounded-2xl bg-gold px-6 py-3.5 text-sm font-bold text-obsidian shadow-[0_16px_32px_-14px_rgba(18,134,90,0.9)] transition duration-300 hover:-translate-y-0.5 hover:bg-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:ring-offset-2 focus-visible:ring-offset-graphite disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <Icon icon={platform === 'ios' ? faShareFromSquare : faDownload} className="h-5 w-5" />
                    {busy ? 'Opening install…' : primaryLabel}
                    <Icon
                      icon={faArrowRight}
                      className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                    />
                  </button>
                )}

                {apkAvailable && platform !== 'ios' ? (
                  <a
                    href="/downloads/foodbridge.apk"
                    download="foodbridge.apk"
                    className="inline-flex items-center gap-2.5 rounded-2xl border border-white/20 bg-white/[0.06] px-6 py-3.5 text-sm font-bold text-white transition duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <Icon icon={faAndroid} className="h-5 w-5 text-emerald-50" />
                    Download Android APK
                  </a>
                ) : null}
              </div>

              {message ? (
                <p className="mt-4 max-w-xl rounded-2xl border border-gold/25 bg-white/[0.06] px-4 py-3 text-sm leading-relaxed text-emerald-50/90" role="status">
                  {message}
                </p>
              ) : null}

              <ul className="mt-8 grid gap-3 text-sm text-emerald-50/80 sm:grid-cols-3">
                <li className="flex items-start gap-2.5">
                  <Icon icon={faBolt} className="mt-0.5 h-4 w-4 shrink-0 text-emerald-50" />
                  Full-screen, fast app experience
                </li>
                <li className="flex items-start gap-2.5">
                  <Icon icon={faWifi} className="mt-0.5 h-4 w-4 shrink-0 text-emerald-50" />
                  Helpful offline screen when connection drops
                </li>
                <li className="flex items-start gap-2.5">
                  <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0 text-emerald-50" />
                  Private data is never cached on the device
                </li>
              </ul>
            </div>

            <div className="mx-auto w-full max-w-[280px]">
              <div className="relative rounded-[2.2rem] border border-white/15 bg-white/[0.05] p-3 shadow-[0_32px_64px_-24px_rgba(0,0,0,0.55)]">
                <div className="overflow-hidden rounded-[1.8rem] bg-gradient-to-b from-[#075C42] via-forest to-forest-900 px-5 pb-8 pt-10 text-center">
                  <Image
                    src="/icons/icon-512.png"
                    alt="FoodBridge app icon"
                    width={112}
                    height={112}
                    loading="eager"
                    className="mx-auto h-28 w-28 rounded-[1.6rem] shadow-[0_20px_40px_-14px_rgba(0,0,0,0.55)] ring-1 ring-white/20"
                  />
                  <p className="mt-5 font-display text-xl font-extrabold tracking-tight text-white">FoodBridge</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-emerald-50/75">
                    Good food deserves a better destination.
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-50">
                    <Icon icon={installed ? faCircleCheck : faDownload} className="h-3 w-3" />
                    {installed ? 'Installed' : 'Free to install'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <IosInstallModal open={iosOpen} onClose={() => setIosOpen(false)} />
    </section>
  );
}
