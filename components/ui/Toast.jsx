'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { faCircleCheck, faCircleExclamation, faCircleInfo, faXmark } from '@fortawesome/free-solid-svg-icons';
import Icon from './Icon';

const ToastContext = createContext(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

const TONE_STYLES = {
  success: { icon: faCircleCheck, bar: 'bg-emerald', iconColor: 'text-emerald' },
  error: { icon: faCircleExclamation, bar: 'bg-danger', iconColor: 'text-danger' },
  info: { icon: faCircleInfo, bar: 'bg-forest', iconColor: 'text-softemerald' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (options) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const item = typeof options === 'string' ? { title: options, tone: 'success' } : { tone: 'success', ...options };
      setToasts((items) => [...items.slice(-3), { ...item, id }]);
      if (item.duration !== 0) {
        setTimeout(() => dismiss(id), item.duration || 5000);
      }
      return id;
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      toast,
      success: (title, message) => toast({ title, message, tone: 'success' }),
      error: (title, message) => toast({ title, message, tone: 'error' }),
      info: (title, message) => toast({ title, message, tone: 'info' }),
      dismiss,
    }),
    [toast, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-4 top-4 z-[120] flex flex-col items-end gap-2 sm:left-auto sm:right-5 sm:w-[380px]"
      >
        {toasts.map((item) => {
          const style = TONE_STYLES[item.tone] || TONE_STYLES.info;
          const toneIcon = style.icon;
          return (
            <div
              key={item.id}
              role="status"
              className="pointer-events-auto relative flex w-full animate-fadeUp items-start gap-3 overflow-hidden rounded-xl border border-line bg-graphite p-4 pr-10 shadow-pop"
            >
              <span className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} aria-hidden="true" />
              <Icon icon={toneIcon} className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                {item.message ? <p className="mt-0.5 text-sm leading-relaxed text-muted">{item.message}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="absolute right-2 top-2 rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
                aria-label="Dismiss notification"
              >
                <Icon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
