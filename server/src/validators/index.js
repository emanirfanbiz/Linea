import {
  CATEGORY_SLUGS,
  MATERIAL_SLUGS,
  COLORS,
  SORT_KEYS,
  LIMITS,
  CART,
} from '../config/constants.js';

// Plain validators. Every function returns { ok: true, value } or { ok: false }.
// They never throw and never echo the bad input back.
// Rules: unknown fields are rejected, and every query value must be a plain
// string. That blocks operator objects like {"$gt":""} and repeated params.

const FAIL = Object.freeze({ ok: false });
const ok = (value) => ({ ok: true, value });

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIZE_RE = /^[A-Za-z0-9]+(?: [A-Za-z0-9]+)?$/; // "7" or "One size"
const INT_RE = /^\d{1,6}$/;
const OBJECT_ID_RE = /^[a-f0-9]{24}$/;
// Search text: letters, digits, spaces, apostrophes and hyphens only.
const Q_RE = /^[\p{L}\p{N} '\-]+$/u;

const ALLOWED_PRODUCT_QUERY = new Set([
  'category',
  'material',
  'stone',
  'color',
  'size',
  'minPrice',
  'maxPrice',
  'availability',
  'featured',
  'sort',
  'limit',
  'page',
  'q',
]);

// "a,b,c" -> ['a','b','c'], or null if anything is wrong.
function parseList(raw, isValid, max = 6) {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 200) return null;
  const parts = raw.split(',');
  if (parts.length > max) return null;
  if (!parts.every(isValid)) return null;
  return [...new Set(parts)];
}

function parseInteger(raw, min, max) {
  if (typeof raw !== 'string' || !INT_RE.test(raw)) return null;
  const n = Number(raw);
  return n >= min && n <= max ? n : null;
}

export function validateProductQuery(query) {
  if (typeof query !== 'object' || query === null || Array.isArray(query)) return FAIL;

  const out = { sort: 'top', limit: LIMITS.defaultLimit, page: 1 };

  for (const [key, raw] of Object.entries(query)) {
    if (!ALLOWED_PRODUCT_QUERY.has(key)) return FAIL; // unknown field
    if (typeof raw !== 'string') return FAIL; // object, array, anything else

    switch (key) {
      case 'category': {
        const v = parseList(raw, (s) => CATEGORY_SLUGS.includes(s));
        if (!v) return FAIL;
        out.category = v;
        break;
      }
      case 'material': {
        const v = parseList(raw, (s) => MATERIAL_SLUGS.includes(s));
        if (!v) return FAIL;
        out.material = v;
        break;
      }
      case 'color': {
        const v = parseList(raw, (s) => COLORS.includes(s));
        if (!v) return FAIL;
        out.color = v;
        break;
      }
      case 'stone': {
        const v = parseList(raw, (s) => s.length <= 30 && SLUG_RE.test(s));
        if (!v) return FAIL;
        out.stone = v;
        break;
      }
      case 'size': {
        const v = parseList(raw, (s) => s.length <= 12 && SIZE_RE.test(s));
        if (!v) return FAIL;
        out.size = v;
        break;
      }
      case 'minPrice':
      case 'maxPrice': {
        // whole dollars in the URL, converted to cents later
        const n = parseInteger(raw, 0, LIMITS.maxPriceDollars);
        if (n === null) return FAIL;
        out[key] = n;
        break;
      }
      case 'q': {
        const text = raw.trim();
        if (text.length < 1 || text.length > 60 || !Q_RE.test(text)) return FAIL;
        out.q = text;
        break;
      }
      case 'availability':
        if (raw !== 'in-stock') return FAIL;
        out.availability = raw;
        break;
      case 'featured':
        if (raw !== 'true') return FAIL;
        out.featured = true;
        break;
      case 'sort':
        if (!SORT_KEYS.includes(raw)) return FAIL;
        out.sort = raw;
        break;
      case 'limit': {
        const n = parseInteger(raw, 1, LIMITS.maxLimit);
        if (n === null) return FAIL;
        out.limit = n;
        break;
      }
      case 'page': {
        const n = parseInteger(raw, 1, LIMITS.maxPage);
        if (n === null) return FAIL;
        out.page = n;
        break;
      }
      default:
        return FAIL;
    }
  }

  if (out.minPrice !== undefined && out.maxPrice !== undefined && out.minPrice > out.maxPrice) {
    return FAIL;
  }
  return ok(out);
}

export function validateSlug(raw) {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 80) return FAIL;
  if (!SLUG_RE.test(raw)) return FAIL;
  return ok(raw);
}

// For routes that accept no query string at all.
export function hasNoQuery(query) {
  return typeof query === 'object' && query !== null && Object.keys(query).length === 0;
}

// POST /api/cart/validate body: { items: [{ productId, variantId, quantity }] }
// Exactly these fields, nothing else. Ids must be 24-char hex strings,
// quantity a whole number 1..max, no duplicate lines, at most `maxLines`.
export function validateCartBody(body) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return FAIL;
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== 'items') return FAIL;

  const { items } = body;
  if (!Array.isArray(items) || items.length > CART.maxLines) return FAIL;

  const out = [];
  const seen = new Set();
  for (const line of items) {
    if (typeof line !== 'object' || line === null || Array.isArray(line)) return FAIL;
    const lineKeys = Object.keys(line);
    if (lineKeys.length !== 3) return FAIL;
    if (!['productId', 'variantId', 'quantity'].every((k) => lineKeys.includes(k))) return FAIL;

    const { productId, variantId, quantity } = line;
    if (typeof productId !== 'string' || !OBJECT_ID_RE.test(productId)) return FAIL;
    if (typeof variantId !== 'string' || !OBJECT_ID_RE.test(variantId)) return FAIL;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > CART.maxQuantity) return FAIL;

    const key = `${productId}:${variantId}`;
    if (seen.has(key)) return FAIL;
    seen.add(key);
    out.push({ productId, variantId, quantity });
  }
  return ok({ items: out });
}
