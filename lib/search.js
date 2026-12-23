// Shared live-donation search/filter logic for browse surfaces.
// Pure functions (no DB / Next imports) so the API route, server pages and
// tests can all build the exact same query. Importing this from the welfare
// browse and public available-food pages replaces their duplicated inline
// query building.

import { AREA_NAMES, CATEGORIES, CATEGORY_VALUES } from './constants.js';

export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// "  Daal   &  Chawal " -> ["daal", "chawal"]; "daal and chawal" -> same.
// Tokens are AND-matched, so word order, extra spaces and "&"/"and" in
// either the query or the stored title no longer hide a donation.
export function normalizeSearchTokens(q = '') {
  const tokens = String(q || '')
    .toLowerCase()
    .replace(/&/g, ' ')
    .split(/[\s+,/]+/)
    .map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}-]+$/gu, ''))
    .filter((t) => t && t !== 'and');
  return [...new Set(tokens)].slice(0, 6).map((t) => t.slice(0, 40));
}

// Accepts "cooked_meals", "Cooked Meals", "cooked-meals" -> "cooked_meals".
export function normalizeCategory(value = '') {
  const raw = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!raw) return '';
  if (CATEGORY_VALUES.includes(raw)) return raw;
  const byLabel = CATEGORIES.find((c) => c.label.toLowerCase().replace(/[\s-]+/g, '_') === raw);
  return byLabel ? byLabel.value : null; // null = supplied but unrecognised
}

// Accepts exact area names case-insensitively, plus unambiguous partials
// ("gulshan" -> ["Gulshan-e-Iqbal"], "nazimabad" -> both Nazimabads).
// Returns [] when nothing was supplied, null when unrecognised.
export function normalizeAreas(value = '') {
  const raw = String(value || '').trim().replace(/\s+/g, ' ');
  if (!raw) return [];
  const exact = AREA_NAMES.find((a) => a.toLowerCase() === raw.toLowerCase());
  if (exact) return [exact];
  const partial = AREA_NAMES.filter((a) => a.toLowerCase().includes(raw.toLowerCase()));
  return partial.length ? partial : null;
}

export function donationSortSpec(sort = 'soonest') {
  // _id tie-break keeps pagination stable when sort keys tie.
  const map = {
    soonest: { pickupWindowEnd: 1, _id: 1 },
    newest: { createdAt: -1, _id: -1 },
    quantity: { quantity: -1, _id: 1 },
  };
  return map[sort] || map.soonest;
}

// Builds the browse query: only live, requestable donations (available or
// requested, pickup window still open, something left to collect).
// Accepted/ready/picked-up donations are intentionally excluded here; the
// accepted organization sees them via its requests/pickups, not browse.
// Returns { query, applied, invalid } — invalid lists filter values that
// were supplied but not recognised, so callers can fail loudly instead of
// silently returning unfiltered results.
export function buildLiveDonationQuery({ q = '', category = '', area = '', minQuantity = '', now = new Date() } = {}) {
  const invalid = [];
  const and = [
    {
      $or: [
        { quantityRemaining: { $gt: 0 } },
        { quantityRemaining: { $exists: false } },
        { quantityRemaining: null },
      ],
    },
  ];
  const query = {
    status: { $in: ['available', 'requested'] },
    pickupWindowEnd: { $gt: now },
  };

  const tokens = normalizeSearchTokens(q);
  for (const token of tokens) {
    const rx = new RegExp(escapeRegex(token), 'i');
    and.push({ $or: [{ title: rx }, { description: rx }, { pickupArea: rx }, { category: rx }] });
  }

  const normalizedCategory = normalizeCategory(category);
  if (normalizedCategory === null) invalid.push(`category "${String(category).trim()}"`);
  else if (normalizedCategory) query.category = normalizedCategory;

  const areas = normalizeAreas(area);
  if (areas === null) invalid.push(`area "${String(area).trim()}"`);
  else if (areas.length === 1) query.pickupArea = areas[0];
  else if (areas.length > 1) query.pickupArea = { $in: areas };

  let min = null;
  if (minQuantity !== '' && minQuantity !== null && minQuantity !== undefined) {
    min = Number(minQuantity);
    if (!Number.isFinite(min) || min <= 0 || min > 100000) {
      invalid.push(`minQuantity "${String(minQuantity).trim()}"`);
      min = null;
    } else {
      // Compare against what is actually left; legacy rows without
      // quantityRemaining fall back to the original quantity.
      and.push({
        $or: [
          { quantityRemaining: { $gte: min } },
          { quantityRemaining: { $exists: false }, quantity: { $gte: min } },
          { quantityRemaining: null, quantity: { $gte: min } },
        ],
      });
    }
  }

  query.$and = and;
  return {
    query,
    invalid,
    applied: {
      q: tokens.join(' '),
      category: normalizedCategory || '',
      areas: areas || [],
      minQuantity: min,
    },
  };
}
