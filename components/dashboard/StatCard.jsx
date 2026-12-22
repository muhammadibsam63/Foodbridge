import Link from 'next/link';
import { formatNumber } from '@/utils/format';
import { cn } from '@/utils/cn';

const TONES = {
  mint: 'bg-mint text-forest',
  forest: 'bg-forest text-white',
  amber: 'bg-[#FDF4DF] text-[#8A5A00]',
  red: 'bg-[#FDECEC] text-[#B42E2E]',
  white: 'bg-canvas text-forest',
};

export default function StatCard({ label, value, icon: Icon, hint, tone = 'mint', href, suffix = '' }) {
  const numeric = typeof value === 'number';
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {Icon ? (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', TONES[tone] || TONES.mint)}>
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="num mt-3 font-display text-[30px] font-extrabold leading-none tracking-tight text-ink">
        {numeric ? formatNumber(value) : value}
        {suffix ? <span className="text-xl">{suffix}</span> : null}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted">{hint}</p> : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="card block p-5 transition duration-200 hover:-translate-y-0.5 hover:border-emerald/30 hover:shadow-lift">
        {content}
      </Link>
    );
  }
  return <div className="card p-5">{content}</div>;
}
