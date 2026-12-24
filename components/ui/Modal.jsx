'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { faTriangleExclamation, faXmark } from '@fortawesome/free-solid-svg-icons';
import Icon from './Icon';
import Button from './Button';
import { cn } from '@/utils/cn';

/**
 * Shared modal. Rendered through a portal into <body> so ancestors with
 * transforms/animations (e.g. the dashboard page fade-up wrapper) can never
 * trap the fixed overlay inside the content column — the backdrop always
 * covers the full viewport, sidebar and topbar included.
 *
 * Structure: fixed overlay (dim + blur) → centered panel capped at
 * 100dvh - margins, flex column → header (shrink-0) / body (flex-1,
 * min-h-0, scrolls) / footer (shrink-0). Only the body scrolls; header
 * and footer stay put and no field is ever clipped under them.
 */
export default function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const dialogRef = useRef(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Callers pass inline onClose arrows (new identity every render). Depending
  // on it here re-ran this effect on every keystroke and the focus timer
  // stole the caret from inputs — typing required re-clicking each time.
  // Keep the latest handler in a ref; run setup only when open changes.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => dialogRef.current?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      clearTimeout(timer);
    };
  }, [open]);

  if (!open || !mounted) return null;

  const widths = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6"
      role="presentation"
    >
      <div
        className="animate-backdrop absolute inset-0 bg-black/55 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        className={cn(
          'animate-pop relative flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-3xl border border-line bg-graphite shadow-pop outline-none',
          'mb-2 sm:mb-0 sm:max-h-[calc(100dvh-3rem)] sm:w-full',
          widths[size] || widths.md
        )}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-graphite px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <h2 id="modal-title" className="font-display text-lg font-bold text-ink">
              {title}
            </h2>
            {description ? <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
            aria-label="Close dialog"
          >
            <Icon icon={faXmark} className="h-5 w-5" />
          </button>
        </div>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          {children}
        </div>
        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line bg-canvas/60 px-5 py-4 sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {tone === 'danger' ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#EFC4BE] bg-[#FBEAE7] p-3.5 text-sm text-[#B23A2E]">
          <Icon icon={faTriangleExclamation} className="mt-0.5 h-5 w-5 shrink-0" />
          <p>This action is recorded in the activity log. The other party will be notified.</p>
        </div>
      ) : null}
      {children}
    </Modal>
  );
}
