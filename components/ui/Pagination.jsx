import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import Icon from './Icon';
import { cn } from '@/utils/cn';

function pageList(page, totalPages) {
  const pages = [];
  const add = (p) => {
    if (p >= 1 && p <= totalPages && !pages.includes(p)) pages.push(p);
  };
  add(1);
  for (let p = page - 1; p <= page + 1; p += 1) add(p);
  add(totalPages);
  pages.sort((a, b) => a - b);
  const result = [];
  let prev = 0;
  for (const p of pages) {
    if (p - prev > 1) result.push('…');
    result.push(p);
    prev = p;
  }
  return result;
}

export default function Pagination({ page = 1, totalPages = 1, onChange, className }) {
  if (totalPages <= 1) return null;
  const items = pageList(page, totalPages);
  return (
    <nav className={cn('flex flex-wrap items-center justify-center gap-1.5', className)} aria-label="Pagination">
      <button
        type="button"
        onClick={() => onChange?.(page - 1)}
        disabled={page <= 1}
        className="btn h-9 w-9 border border-line bg-graphite text-ink transition hover:border-emerald/40 disabled:opacity-40"
        aria-label="Previous page"
      >
        <Icon icon={faChevronLeft} className="h-3.5 w-3.5" />
      </button>
      {items.map((item, index) =>
        item === '…' ? (
          <span key={`gap-${index}`} className="px-1.5 text-sm text-muted">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange?.(item)}
            aria-current={item === page ? 'page' : undefined}
            className={cn(
              'btn h-9 min-w-9 px-3 text-sm',
              item === page ? 'bg-forest text-white' : 'border border-line bg-graphite text-ink hover:border-emerald/40'
            )}
          >
            {item}
          </button>
        )
      )}
      <button
        type="button"
        onClick={() => onChange?.(page + 1)}
        disabled={page >= totalPages}
        className="btn h-9 w-9 border border-line bg-graphite text-ink transition hover:border-emerald/40 disabled:opacity-40"
        aria-label="Next page"
      >
        <Icon icon={faChevronRight} className="h-3.5 w-3.5" />
      </button>
    </nav>
  );
}
