import Link from 'next/link';
import { faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/utils/cn';
import Icon, { AnyIcon } from '@/components/ui/Icon';
import CountUp from '@/components/anim/CountUp';

const TONES = {
  mint: 'border border-gold/25 bg-charcoal text-gold',
  forest: 'bg-forest text-white',
  amber: 'bg-[#332B1C] text-[#D9B878]',
  red: 'bg-[#3A2622] text-[#D89A91]',
  white: 'bg-soft text-softemerald',
};

export default function StatCard({ label, value, icon, hint, tone = 'mint', href, suffix = '' }) {
  const numeric = typeof value === 'number';
  const content = (
    <>
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-goldmuted via-gold to-emeralddeep opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium leading-snug text-muted">{label}</p>
        {icon ? (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105', TONES[tone] || TONES.mint)}>
            <AnyIcon icon={icon} className="h-[18px] w-[18px]" />
          </span>
        ) : null}
      </div>
      <p className="num mt-3 font-display text-[32px] font-extrabold leading-none tracking-tight text-ink">
        {numeric ? <CountUp value={value} duration={1.1} /> : value}
        {suffix ? <span className="text-xl">{suffix}</span> : null}
      </p>
      <div className="mt-2 flex items-end justify-between gap-2">
        {hint ? <p className="text-xs leading-relaxed text-muted">{hint}</p> : <span />}
        {href ? (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-soft text-muted transition group-hover:bg-mint group-hover:text-softemerald">
            <Icon icon={faArrowRight} className="h-3 w-3" />
          </span>
        ) : null}
      </div>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="card group relative block overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift active:scale-[0.99]"
      >
        {content}
      </Link>
    );
  }
  return <div className="card group relative overflow-hidden p-5">{content}</div>;
}
