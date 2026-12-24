'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { faFilter, faMagnifyingGlass, faRotateLeft, faXmark } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { AREA_NAMES, CATEGORIES, SORT_OPTIONS, categoryLabel } from '@/lib/constants';
import { cn } from '@/utils/cn';

// URL-driven filters for the public Available Food page and the welfare browse page.
// Props and query-param contract are unchanged: q, category, area, sort, minQuantity.
export default function FoodFilters({ basePath, initial = {}, showQuantity = false }) {
  const router = useRouter();
  const [q, setQ] = useState(initial.q || '');
  const [category, setCategory] = useState(initial.category || '');
  const [area, setArea] = useState(initial.area || '');
  const [sort, setSort] = useState(initial.sort || 'soonest');
  const [minQuantity, setMinQuantity] = useState(initial.minQuantity || '');

  useEffect(() => {
    setQ(initial.q || '');
    setCategory(initial.category || '');
    setArea(initial.area || '');
    setSort(initial.sort || 'soonest');
    setMinQuantity(initial.minQuantity || '');
  }, [initial.q, initial.category, initial.area, initial.sort, initial.minQuantity]);

  function apply(next = {}) {
    const values = { q, category, area, sort, minQuantity, ...next };
    const params = new URLSearchParams();
    if (values.q?.trim()) params.set('q', values.q.trim());
    if (values.category) params.set('category', values.category);
    if (values.area) params.set('area', values.area);
    if (values.sort && values.sort !== 'soonest') params.set('sort', values.sort);
    if (showQuantity && values.minQuantity) params.set('minQuantity', values.minQuantity);
    const query = params.toString();
    router.push(query ? `${basePath}?${query}` : basePath);
  }

  function reset() {
    setQ('');
    setCategory('');
    setArea('');
    setSort('soonest');
    setMinQuantity('');
    router.push(basePath);
  }

  const activeChips = [
    q.trim() ? { key: 'q', label: `“${q.trim()}”`, clear: () => { setQ(''); apply({ q: '' }); } } : null,
    category ? { key: 'category', label: categoryLabel(category), clear: () => { setCategory(''); apply({ category: '' }); } } : null,
    area ? { key: 'area', label: area, clear: () => { setArea(''); apply({ area: '' }); } } : null,
    showQuantity && minQuantity
      ? { key: 'minQuantity', label: `Min quantity ${minQuantity}`, clear: () => { setMinQuantity(''); apply({ minQuantity: '' }); } }
      : null,
  ].filter(Boolean);
  const hasFilters = activeChips.length > 0 || (sort && sort !== 'soonest');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      className="card relative overflow-hidden p-4 shadow-lift sm:p-5"
      role="search"
      aria-label="Filter donations"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-goldmuted via-gold to-emeralddeep" aria-hidden="true" />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor="filter-q" className="field-label">
            Search food
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
              <Icon icon={faMagnifyingGlass} className="h-4 w-4" />
            </span>
            <input
              id="filter-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search food, area or description…"
              className="field-input h-12 rounded-2xl pl-10 pr-10"
              maxLength={80}
            />
            {q ? (
              <button
                type="button"
                onClick={() => { setQ(''); apply({ q: '' }); }}
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-soft hover:text-ink"
                aria-label="Clear search"
              >
                <Icon icon={faXmark} className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className={cn('grid grid-cols-2 gap-3', showQuantity ? 'sm:grid-cols-4' : 'sm:grid-cols-3', 'lg:flex lg:flex-wrap')}>
          <div className="min-w-0 lg:w-44">
            <label htmlFor="filter-category" className="field-label">
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => { setCategory(e.target.value); apply({ category: e.target.value }); }}
              className="field-input h-12 rounded-2xl"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0 lg:w-44">
            <label htmlFor="filter-area" className="field-label">
              Area
            </label>
            <select
              id="filter-area"
              value={area}
              onChange={(e) => { setArea(e.target.value); apply({ area: e.target.value }); }}
              className="field-input h-12 rounded-2xl"
            >
              <option value="">All Karachi</option>
              {AREA_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          {showQuantity ? (
            <div className="min-w-0 lg:w-32">
              <label htmlFor="filter-qty" className="field-label">
                Min quantity
              </label>
              <input
                id="filter-qty"
                type="number"
                min="1"
                step="any"
                inputMode="decimal"
                value={minQuantity}
                onChange={(e) => setMinQuantity(e.target.value)}
                onBlur={() => apply()}
                placeholder="Any"
                className="field-input h-12 rounded-2xl"
              />
            </div>
          ) : null}
          <div className="min-w-0 lg:w-44">
            <label htmlFor="filter-sort" className="field-label">
              Sort by
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => { setSort(e.target.value); apply({ sort: e.target.value }); }}
              className="field-input h-12 rounded-2xl"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="btn h-12 flex-1 bg-forest px-5 text-sm text-white shadow-soft transition hover:bg-forest-800 active:scale-[0.98] lg:flex-none"
          >
            <Icon icon={faFilter} className="h-4 w-4" />
            Apply
          </button>
          {hasFilters ? (
            <button
              type="button"
              onClick={reset}
              className="btn h-12 border border-line bg-graphite px-4 text-sm text-ink transition hover:border-emerald/40 hover:text-softemerald active:scale-[0.98]"
              aria-label="Clear all filters"
            >
              <Icon icon={faRotateLeft} className="h-4 w-4" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {activeChips.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Active filters</span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="chip transition hover:border-emerald/40 hover:bg-mint active:scale-[0.97]"
              aria-label={`Remove filter ${chip.label}`}
            >
              {chip.label}
              <Icon icon={faXmark} className="h-3 w-3 text-muted" />
            </button>
          ))}
        </div>
      ) : null}
    </form>
  );
}
