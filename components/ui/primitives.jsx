'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import {
  faChevronDown,
  faCloudArrowUp,
  faMagnifyingGlass,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import Icon from './Icon';
import { cn } from '@/utils/cn';

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <span
      className={cn('inline-block animate-spin rounded-full border-[2.5px] border-charcoal border-t-gold', className)}
      role="status"
      aria-label="Loading"
    />
  );
}

export const Input = forwardRef(function Input({ label, error, hint, icon, className, id, ...props }, ref) {
  const inputId = id || props.name;
  return (
    <div>
      {label ? (
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
      ) : null}
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <Icon icon={icon} className="h-4 w-4" />
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          className={cn('field-input', icon && 'pl-10', error && 'field-input-error', className)}
          {...props}
        />
      </div>
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
});

export const Select = forwardRef(function Select({ label, error, hint, className, id, children, ...props }, ref) {
  const inputId = id || props.name;
  return (
    <div>
      {label ? (
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          ref={ref}
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          className={cn('field-input appearance-none pr-10', error && 'field-input-error', className)}
          {...props}
        >
          {children}
        </select>
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted">
          <Icon icon={faChevronDown} className="h-3.5 w-3.5" />
        </span>
      </div>
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, hint, className, id, ...props }, ref) {
  const inputId = id || props.name;
  return (
    <div>
      {label ? (
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        className={cn('field-input resize-y', error && 'field-input-error', className)}
        {...props}
      />
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
});

export function SearchBar({ value, onChange, placeholder = 'Search…', className, label = 'Search' }) {
  return (
    <div className={cn('relative', className)}>
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
        <Icon icon={faMagnifyingGlass} className="h-4 w-4" />
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="field-input pl-10 pr-9"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-soft hover:text-ink"
        >
          <Icon icon={faXmark} className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function FilterBar({ children, className }) {
  return (
    <div className={cn('card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end', className)}>{children}</div>
  );
}

export function Tooltip({ label, children }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg border border-forest-900 bg-forest-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-pop transition duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

export function Dropdown({ trigger, children, align = 'right', className }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open ]);
  return (
    <div ref={ref} className={cn('relative', className)}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="inline-flex">
        {trigger}
      </button>
      {open ? (
        <div
          role="menu"
          onClick={() => setOpen(false)}
          className={cn(
            'animate-pop absolute top-full z-40 mt-2 min-w-56 overflow-hidden rounded-2xl border border-line bg-graphite p-1.5 shadow-pop',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function DataTable({ columns, rows, rowKey, empty, className, minWidth = '720px' }) {
  if (!rows?.length && empty) return empty;
  return (
    <div className={cn('card scrollbar-thin overflow-x-auto', className)}>
      <table className="w-full border-collapse" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-line bg-soft/70">
            {columns.map((col) => (
              <th key={col.key} className={cn('table-th', col.align === 'right' && 'text-right', col.className)}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, i) => (
            <tr key={rowKey ? rowKey(row) : i} className="transition hover:bg-soft/60">
              {columns.map((col) => (
                <td key={col.key} className={cn('table-td', col.align === 'right' && 'text-right')}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FileUpload({ label, hint, accept, onFile, previewUrl, progress, error, id = 'file-upload' }) {
  const [drag, setDrag] = useState(false);
  return (
    <div>
      {label ? <span className="field-label">{label}</span> : null}
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const file = e.dataTransfer.files?.[0];
          if (file) onFile?.(file);
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center transition',
          drag ? 'border-emerald bg-mint/60' : 'border-line bg-soft/50 hover:border-emerald/50 hover:bg-mint/40',
          error && 'border-danger/60'
        )}
      >
        {previewUrl ? (
          <img src={previewUrl} alt="Upload preview" className="max-h-44 w-auto rounded-xl object-cover shadow-card" />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-graphite text-emerald shadow-soft">
            <Icon icon={faCloudArrowUp} className="h-5 w-5" />
          </span>
        )}
        <span className="text-sm font-semibold text-ink">Click to upload or drag and drop</span>
        {hint ? <span className="text-xs text-muted">{hint}</span> : null}
        {typeof progress === 'number' && progress > 0 && progress < 100 ? (
          <span className="mt-1 h-1.5 w-48 overflow-hidden rounded-full bg-emerald-100">
            <span className="block h-full rounded-full bg-emerald transition-all" style={{ width: `${progress}%` }} />
          </span>
        ) : null}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile?.(file);
          e.target.value = '';
        }}
      />
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

export function ImagePreview({ src, alt = 'Preview', onRemove, className }) {
  if (!src) return null;
  return (
    <div className={cn('group relative overflow-hidden rounded-2xl border border-line', className)}>
      <img src={src} alt={alt} className="h-full w-full object-cover" />
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove image"
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-danger"
        >
          <Icon icon={faXmark} className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
