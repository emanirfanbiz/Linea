// Phase 5 catalog helpers: filter state <-> URL <-> API query, and product helpers.
// Everything read from the URL goes through parseShopParams, which keeps only
// known keys and known values (it mirrors the server validators). Nothing
// else is ever sent to the API.

export const CATEGORIES = [
  { slug: 'rings', name: 'Rings' },
  { slug: 'bracelets', name: 'Bracelets' },
  { slug: 'necklaces', name: 'Necklaces' },
  { slug: 'earrings', name: 'Earrings' },
];
export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

export const MATERIALS = {
  '18k-gold-vermeil': '18k Gold Vermeil',
  '14k-gold-vermeil': '14k Gold Vermeil',
  'sterling-silver-925': 'Sterling Silver 925',
  'gold-plated-steel': 'Gold Plated Steel',
  'gold-silver-plated': 'Gold & Silver Plated',
};
export const STONES = {
  zirconia: 'Zirconia',
  'white-topaz': 'White topaz',
  pave: 'Pavé',
  pearl: 'Pearl',
};
export const COLORS = { silver: 'Silver', gold: 'Gold', 'rose-gold': 'Rose gold' };
// Full class names written out so Tailwind can see them.
export const SWATCH = { silver: 'bg-neutral-300', gold: 'bg-gold', 'rose-gold': 'bg-rose' };
export const SIZES = ['5', '6', '7', '8', '9', 'One size'];

export const SORTS = [
  { value: 'top', label: 'Top match' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];
export const BADGE_LABELS = { trending: 'Trending', 'best-seller': 'Best seller', 'new-in': 'New in' };

export const PAGE_SIZE = 8;
const LIST_MAX = 6;
const PRICE_MAX = 100000;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const EMPTY_FILTERS = Object.freeze({
  category: [],
  material: [],
  stone: [],
  color: [],
  size: [],
  availability: false,
  featured: false,
  minPrice: null,
  maxPrice: null,
  q: '',
  sort: 'top',
});

export const isValidSlug = (s) => typeof s === 'string' && s.length > 0 && s.length <= 80 && SLUG_RE.test(s);

function pickList(raw, allowed) {
  if (typeof raw !== 'string') return [];
  const out = [];
  for (const part of raw.split(',')) {
    if (allowed.includes(part) && !out.includes(part)) out.push(part);
  }
  return out.slice(0, LIST_MAX);
}

// Search text: same rule as the server (letters, digits, spaces, ' and -).
function pickQuery(raw) {
  if (typeof raw !== 'string') return '';
  const text = raw.trim();
  return text.length >= 1 && text.length <= 60 && /^[\p{L}\p{N} '\-]+$/u.test(text) ? text : '';
}

function pickInt(raw) {
  if (typeof raw !== 'string' || !/^\d{1,6}$/.test(raw)) return null;
  const n = Number(raw);
  return n <= PRICE_MAX ? n : null;
}

// URLSearchParams -> clean filter state. Unknown keys and bad values are dropped.
export function parseShopParams(params) {
  const get = (key) => params.get(key) ?? '';
  let min = pickInt(get('minPrice'));
  let max = pickInt(get('maxPrice'));
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  const sort = get('sort');
  return {
    category: pickList(get('category'), CATEGORY_SLUGS),
    material: pickList(get('material'), Object.keys(MATERIALS)),
    stone: pickList(get('stone'), Object.keys(STONES)),
    color: pickList(get('color'), Object.keys(COLORS)),
    size: pickList(get('size'), SIZES),
    availability: get('availability') === 'in-stock',
    featured: get('featured') === 'true',
    minPrice: min,
    maxPrice: max,
    q: pickQuery(get('q')),
    sort: SORTS.some((s) => s.value === sort) ? sort : 'top',
  };
}

// Filter state -> shareable URL params. Defaults are left out.
export function toSearchParams(f) {
  const p = new URLSearchParams();
  for (const key of ['category', 'material', 'stone', 'color', 'size']) {
    if (f[key].length > 0) p.set(key, f[key].join(','));
  }
  if (f.availability) p.set('availability', 'in-stock');
  if (f.featured) p.set('featured', 'true');
  if (f.minPrice !== null) p.set('minPrice', String(f.minPrice));
  if (f.maxPrice !== null) p.set('maxPrice', String(f.maxPrice));
  if (f.q) p.set('q', f.q);
  if (f.sort !== 'top') p.set('sort', f.sort);
  return p;
}

// Filter state -> the query string for GET /api/products.
export function toApiQuery(f, page = 1) {
  const p = toSearchParams(f);
  p.set('sort', f.sort);
  p.set('limit', String(PAGE_SIZE));
  p.set('page', String(page));
  return p.toString();
}

export const toggleInList = (list, value) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

// "Clear all" keeps the category (it is the page you are on) and the sort.
// It also clears the search text, which shows up as a chip.
export const resetFilters = (f) => ({ ...EMPTY_FILTERS, category: f.category, sort: f.sort });

export function formatMoney(cents) {
  const dollars = cents / 100;
  return Number.isInteger(dollars)
    ? `$${dollars.toLocaleString('en-US')}`
    : `$${dollars.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function priceLabel(f) {
  if (f.minPrice !== null && f.maxPrice !== null) return `$${f.minPrice} to $${f.maxPrice}`;
  if (f.maxPrice !== null) return `Under $${f.maxPrice}`;
  if (f.minPrice !== null) return `From $${f.minPrice}`;
  return '';
}

// Removable chips under the page title. Category is not a chip: it is the tab.
export function activeChips(f) {
  const chips = [];
  if (f.q) chips.push({ id: 'q', label: `Search: \u201c${f.q}\u201d`, patch: { q: '' } });
  for (const v of f.material) chips.push({ id: `material:${v}`, label: MATERIALS[v], patch: { material: f.material.filter((x) => x !== v) } });
  for (const v of f.stone) chips.push({ id: `stone:${v}`, label: STONES[v], patch: { stone: f.stone.filter((x) => x !== v) } });
  for (const v of f.color) chips.push({ id: `color:${v}`, label: COLORS[v], patch: { color: f.color.filter((x) => x !== v) } });
  for (const v of f.size) chips.push({ id: `size:${v}`, label: v === 'One size' ? v : `Size ${v}`, patch: { size: f.size.filter((x) => x !== v) } });
  if (f.availability) chips.push({ id: 'availability', label: 'In stock', patch: { availability: false } });
  if (f.featured) chips.push({ id: 'featured', label: 'Featured', patch: { featured: false } });
  if (f.minPrice !== null || f.maxPrice !== null) {
    chips.push({ id: 'price', label: priceLabel(f), patch: { minPrice: null, maxPrice: null } });
  }
  return chips;
}

// ---- products ----

const asStringArray = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

// The API item -> the shape the UI uses. Returns null if it is unusable.
export function toProduct(raw) {
  if (!raw || typeof raw !== 'object' || !isValidSlug(raw.slug) || typeof raw.name !== 'string') return null;
  const sizes = Array.isArray(raw.sizes)
    ? raw.sizes
        .filter((s) => s && typeof s.id === 'string' && typeof s.label === 'string')
        .map((s) => ({ id: s.id, label: s.label, stock: Number.isFinite(s.stock) ? Math.max(0, s.stock) : 0 }))
    : [];
  return {
    id: String(raw.id),
    slug: raw.slug,
    name: raw.name,
    category: CATEGORY_SLUGS.includes(raw.category) ? raw.category : 'rings',
    description: typeof raw.description === 'string' ? raw.description : '',
    material: raw.material,
    materialLabel: typeof raw.materialLabel === 'string' ? raw.materialLabel : '',
    stone: typeof raw.stone === 'string' ? raw.stone : 'none',
    color: raw.color,
    priceCents: Number.isFinite(raw.priceCents) ? raw.priceCents : 0,
    compareAtCents: Number.isFinite(raw.compareAtCents) ? raw.compareAtCents : null,
    onSale: Boolean(raw.onSale),
    badge: typeof raw.badge === 'string' ? raw.badge : null,
    images: asStringArray(raw.images),
    thumb: typeof raw.thumb === 'string' ? raw.thumb : '',
    sizes,
  };
}

export const totalStock = (p) => p.sizes.reduce((n, s) => n + s.stock, 0);
export const firstAvailableSize = (p) => p.sizes.find((s) => s.stock > 0) ?? null;
export const isOneSize = (p) => p.sizes.length === 1;

// "Material, Stone" line under the product name.
export function detailLine(p) {
  const parts = [p.materialLabel];
  if (p.stone && p.stone !== 'none' && STONES[p.stone]) parts.push(STONES[p.stone]);
  return parts.filter(Boolean).join(', ');
}

// The single tag on a card photo: low stock wins, then the badge.
export function cardTag(p) {
  const total = totalStock(p);
  if (total > 0 && total <= 3) return { label: `Only ${total} left`, tone: 'low' };
  if (p.badge && BADGE_LABELS[p.badge]) return { label: BADGE_LABELS[p.badge], tone: 'tag' };
  return null;
}

// Fetch helper: throws an Error with .status for non-2xx responses.
export async function fetchJson(path, signal) {
  const res = await fetch(path, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}
