import { faInbox } from '@fortawesome/free-solid-svg-icons';
import { AnyIcon } from './Icon';
import { cn } from '@/utils/cn';

export default function EmptyState({ icon = faInbox, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-graphite/60 px-6 py-12 text-center', className)}>
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/25 bg-charcoal text-gold">
        <AnyIcon icon={icon} className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-bold text-ink">{title}</h3>
      {description ? <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
