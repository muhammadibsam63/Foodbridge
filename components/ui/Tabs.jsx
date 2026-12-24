import { cn } from '@/utils/cn';

export default function Tabs({ tabs = [], value, onChange, className }) {
  return (
    <div className={cn('scrollbar-thin flex gap-1.5 overflow-x-auto rounded-xl border border-line bg-graphite p-1.5', className)} role="tablist">
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(tab.value)}
            className={cn(
              'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition',
              active ? 'bg-gold font-bold text-obsidian shadow-gold' : 'text-muted hover:bg-charcoal hover:text-ivory'
            )}
          >
            {tab.label}
            {tab.count !== undefined && tab.count !== null ? (
              <span
                className={cn(
                  'num rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none',
                  active ? 'bg-obsidian/20 text-obsidian' : 'bg-charcoal text-muted'
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
