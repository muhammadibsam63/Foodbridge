import { STATUS_META } from '@/lib/constants';
import { cn } from '@/utils/cn';

const TONES = {
  green: 'border-emeralddeep/50 bg-[#E8F7EF] text-[#0B6B47]',
  mint: 'border-gold/40 bg-[#E8F7EF] text-gold-soft',
  dark: 'border-emeralddeep bg-emeralddeep text-white',
  amber: 'border-amberbrand/40 bg-[#FBF3E2] text-[#96690F]',
  red: 'border-mutedred/40 bg-[#FBEAE7] text-[#B23A2E]',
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
