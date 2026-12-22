import Link from 'next/link';
import { cn } from '@/utils/cn';

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#075B39" />
      <path d="M8 26c3.5-8 20.5-8 24 0" fill="none" stroke="#DDF5E8" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M7 29h26" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M13 26v-3.4M20 22.6v-2.4M27 26v-3.4" stroke="#DDF5E8" strokeWidth="2" strokeLinecap="round" />
      <path d="M27.5 9.5c2.6.2 4.3 1.5 4.8 4.2-2.9.4-4.6-.9-4.8-4.2z" fill="#4FC98A" />
    </svg>
  );
}

export default function Logo({ href = '/', variant = 'dark', className, markClassName }) {
  return (
    <Link href={href} className={cn('group inline-flex items-center gap-2.5 rounded-xl', className)} aria-label="FoodBridge home">
      <LogoMark className={cn('transition-transform duration-300 group-hover:-rotate-3', markClassName)} />
      <span className={cn('font-display text-[19px] font-extrabold tracking-tight', variant === 'light' ? 'text-white' : 'text-ink')}>
        Food<span className={variant === 'light' ? 'text-mint' : 'text-emerald'}>Bridge</span>
      </span>
    </Link>
  );
}
