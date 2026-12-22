import { STATUS_META } from '@/lib/constants';
import { cn } from '@/utils/cn';

const TONES = {
  green: 'border-emerald-100 bg-emerald-50 text-forest',
  mint: 'border-emerald-200 bg-mint text-forest',
  dark: 'border-forest bg-forest text-white',
  amber: 'border-[#F6E3B4] bg-[#FDF4DF] text-[#8A5A00]',
  red: 'border-[#F7CCCC] bg-[#FDECEC] text-[#B42E2E]',
  slate: 'border-line bg-canvas text-muted',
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
