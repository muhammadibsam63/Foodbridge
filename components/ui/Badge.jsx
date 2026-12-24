import { STATUS_META } from '@/lib/constants';
import { cn } from '@/utils/cn';

const TONES = {
  green: 'border-emeralddeep/50 bg-[#223128] text-[#9DBFA9]',
  mint: 'border-gold/40 bg-[#2E2A1E] text-gold-soft',
  dark: 'border-emeralddeep bg-emeralddeep text-ivory',
  amber: 'border-amberbrand/40 bg-[#332B1C] text-[#D9B878]',
  red: 'border-mutedred/40 bg-[#3A2622] text-[#D89A91]',
  slate: 'border-line bg-charcoal text-cream/80',
};

export default function Badge({ tone = 'slate', className, children, ...props }) {
  return (
    <span className={cn('badge', TONES[tone] || TONES.slate, className)} {...props}>
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }) {
  const meta = STATUS_META[status] || { label: String(status || '').replaceAll('_', ' '), tone: 'slate' };
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}
