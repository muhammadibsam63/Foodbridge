import Link from 'next/link';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { cn } from '@/utils/cn';

function buildHref(basePath, params, page) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && key !== 'page') search.set(key, String(value));
  });
  if (page > 1) search.set('page', String(page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

// Server-friendly pagination built from links so pages stay crawlable and work without JS.
export default function PaginationLinks({ page = 1, totalPages = 1, basePath, params = {}, className }) {
  if (totalPages <= 1) return null;
  const items = [];
  const add = (p) => {
    if (p >= 1 && p <= totalPages && !items.includes(p)) items.push(p);
  };
  add(1);
  add(page - 1);
  add(page);
  add(page + 1);
  add(totalPages);
  items.sort((a, b) => a - b);

  const rendered = [];
  let prev = 0;
  for (const p of items) {
    if (p - prev > 1) rendered.push('gap');
    rendered.push(p);
    prev = p;
  }

  const baseBtn =
    'btn h-10 min-w-10 rounded-xl px-3 text-sm transition active:scale-95';
  const idleBtn = 'border border-line bg-graphite text-ink shadow-soft hover:border-emerald/40 hover:text-softemerald';

  return (
    <nav className={cn('flex flex-wrap items-center justify-center gap-1.5', className)} aria-label="Pagination">
      {page > 1 ? (
        <Link href={buildHref(basePath, params, page - 1)} className={cn(baseBtn, idleBtn)} aria-label="Previous page">
          <Icon icon={faChevronLeft} className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Previous</span>
        </Link>
      ) : (
        <span className={cn(baseBtn, idleBtn, 'cursor-not-allowed opacity-40')} aria-hidden="true">
          <Icon icon={faChevronLeft} className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}
      {rendered.map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className="px-1.5 text-sm text-muted" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={buildHref(basePath, params, item)}
            aria-current={item === page ? 'page' : undefined}
            aria-label={`Page ${item}`}
            className={cn(
              baseBtn,
              'num',
              item === page ? 'bg-forest font-bold text-white shadow-lift' : idleBtn
            )}
          >
            {item}
          </Link>
        )
      )}
      {page < totalPages ? (
        <Link href={buildHref(basePath, params, page + 1)} className={cn(baseBtn, idleBtn)} aria-label="Next page">
          <span className="hidden sm:inline">Next</span>
          <Icon icon={faChevronRight} className="h-3.5 w-3.5" />
        </Link>
      ) : (
        <span className={cn(baseBtn, idleBtn, 'cursor-not-allowed opacity-40')} aria-hidden="true">
          <span className="hidden sm:inline">Next</span>
          <Icon icon={faChevronRight} className="h-3.5 w-3.5" />
        </span>
      )}
    </nav>
  );
}
