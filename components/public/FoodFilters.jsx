'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { AREA_NAMES, CATEGORIES, SORT_OPTIONS } from '@/lib/constants';

// URL-driven filters for the public Available Food page and the welfare browse page.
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

  const hasFilters = Boolean(q || category || area || minQuantity || (sort && sort !== 'soonest'));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      className="card p-4 sm:p-5"
      role="search"
      aria-label="Filter donations"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="flex-1">
          <label htmlFor="filter-q" className="field-label">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="filter-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search food, area or description…"
              className="field-input pl-9"
              maxLength={80}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:flex lg:flex-wrap">
          <div className="min-w-0 lg:w-40">
            <label htmlFor="filter-category" className="field-label">
              Category
            </label>
            <select id="filter-category" value={category} onChange={(e) => { setCategory(e.target.value); apply({ category: e.target.value }); }} className="field-input">
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0 lg:w-40">
            <label htmlFor="filter-area" className="field-label">
              Area
            </label>
            <select id="filter-area" value={area} onChange={(e) => { setArea(e.target.value); apply({ area: e.target.value }); }} className="field-input">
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
                className="field-input"
              />
            </div>
          ) : null}
          <div className="min-w-0 lg:w-40">
            <label htmlFor="filter-sort" className="field-label">
              Sort by
            </label>
            <select id="filter-sort" value={sort} onChange={(e) => { setSort(e.target.value); apply({ sort: e.target.value }); }} className="field-input">
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="submit" className="btn h-11 bg-forest px-4 text-sm text-white hover:bg-forest-800">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Apply
          </button>
          {hasFilters ? (
            <button type="button" onClick={reset} className="btn h-11 border border-line bg-white px-3.5 text-sm text-ink hover:border-emerald/40" aria-label="Clear filters">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}
