import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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

  return (
    <nav className={cn('flex flex-wrap items-center justify-center gap-1.5', className)} aria-label="Pagination">
      {page > 1 ? (
        <Link href={buildHref(basePath, params, page - 1)} className="btn h-9 w-9 border border-line bg-white text-ink hover:border-emerald/40" aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </Link>
      ) : (
        <span className="btn h-9 w-9 border border-line bg-white text-ink opacity-40" aria-hidden="true">
          <ChevronLeft className="h-4 w-4" />
        </span>
      )}
      {rendered.map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className="px-1.5 text-sm text-muted">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={buildHref(basePath, params, item)}
            aria-current={item === page ? 'page' : undefined}
            className={cn('btn h-9 min-w-9 px-3 text-sm', item === page ? 'bg-forest text-white' : 'border border-line bg-white text-ink hover:border-emerald/40')}
          >
            {item}
          </Link>
        )
      )}
      {page < totalPages ? (
        <Link href={buildHref(basePath, params, page + 1)} className="btn h-9 w-9 border border-line bg-white text-ink hover:border-emerald/40" aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className="btn h-9 w-9 border border-line bg-white text-ink opacity-40" aria-hidden="true">
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
