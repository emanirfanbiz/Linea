// Plain validators for the admin API. Every body must have EXACTLY the expected
// keys, strings where strings are expected, no operator objects.
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v, min, max) => typeof v === 'string' && v.length >= min && v.length <= max;
const SAFE = /^[^<>\u0000-\u001f\u007f]*$/; // no angle brackets, no control characters
const SAFE_TEXT = /^[^<>\u0000-\u0009\u000b-\u001f\u007f]*$/; // same, but newlines allowed
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SIZE_LABEL = /^[A-Za-z0-9 ./-]{1,12}$/;
const exactKeys = (obj, keys) => {
  const have = Object.keys(obj);
  return have.length === keys.length && keys.every((k) => have.includes(k));
};

export const isId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/.test(v);

export function validateLogin(body) {
  if (!isPlain(body)) return { ok: false };
  const allowed = ['email', 'password', 'turnstileToken'];
  if (!Object.keys(body).every((k) => allowed.includes(k))) return { ok: false };
  const { email, password, turnstileToken } = body;
  if (!isStr(email, 5, 120) || !isStr(password, 1, 200)) return { ok: false };
  if (turnstileToken !== undefined && !isStr(turnstileToken, 0, 2048)) return { ok: false };
  return { ok: true, value: { email, password, turnstileToken: turnstileToken ?? '' } };
}

const PRODUCT_KEYS = [
  'name', 'slug', 'category', 'description', 'material', 'stone', 'color',
  'priceCents', 'compareAtCents', 'badge', 'featured', 'rank', 'photoSet', 'sizes',
];
const SIZE_KEYS = ['id', 'label', 'stock'];

// ctx: { categories, materials, colors, badges, photoSets: Set }
export function validateProductBody(body, ctx, { creating }) {
  if (!isPlain(body) || !exactKeys(body, PRODUCT_KEYS)) return { ok: false, fields: [] };
  const bad = [];
  const v = {};

  if (isStr(body.name, 2, 120) && SAFE.test(body.name.trim())) v.name = body.name.trim();
  else bad.push('name');

  if (isStr(body.slug, 2, 80) && SLUG.test(body.slug)) v.slug = body.slug;
  else bad.push('slug');

  if (typeof body.category === 'string' && ctx.categories.includes(body.category)) v.category = body.category;
  else bad.push('category');

  if (isStr(body.description, 0, 2000) && SAFE_TEXT.test(body.description)) v.description = body.description.trim();
  else bad.push('description');

  if (typeof body.material === 'string' && ctx.materials.includes(body.material)) v.material = body.material;
  else bad.push('material');

  if (typeof body.color === 'string' && ctx.colors.includes(body.color)) v.color = body.color;
  else bad.push('color');

  if (isStr(body.stone, 1, 30) && SAFE.test(body.stone.trim())) v.stone = body.stone.trim();
  else bad.push('stone');

  if (Number.isInteger(body.priceCents) && body.priceCents >= 100 && body.priceCents <= 1_000_000) v.priceCents = body.priceCents;
  else bad.push('priceCents');

  if (body.compareAtCents === null) v.compareAtCents = null;
  else if (Number.isInteger(body.compareAtCents) && body.compareAtCents <= 1_000_000 && body.compareAtCents > (v.priceCents ?? Infinity)) {
    v.compareAtCents = body.compareAtCents;
  } else bad.push('compareAtCents');

  if (body.badge === null || (typeof body.badge === 'string' && ctx.badges.includes(body.badge))) v.badge = body.badge;
  else bad.push('badge');

  if (typeof body.featured === 'boolean') v.featured = body.featured;
  else bad.push('featured');

  if (Number.isInteger(body.rank) && body.rank >= 0 && body.rank <= 9999) v.rank = body.rank;
  else bad.push('rank');

  if (body.photoSet === null) {
    if (creating) bad.push('photoSet');
    else v.photoSet = null;
  } else if (typeof body.photoSet === 'string' && ctx.photoSets.has(body.photoSet)) v.photoSet = body.photoSet;
  else bad.push('photoSet');

  const sizesOk =
    Array.isArray(body.sizes) &&
    body.sizes.length >= 1 &&
    body.sizes.length <= 10 &&
    body.sizes.every(
      (s) =>
        isPlain(s) &&
        exactKeys(s, SIZE_KEYS) &&
        (s.id === null || (isId(s.id) && !creating)) &&
        typeof s.label === 'string' &&
        SIZE_LABEL.test(s.label) &&
        Number.isInteger(s.stock) &&
        s.stock >= 0 &&
        s.stock <= 9999
    ) &&
    new Set(body.sizes.map((s) => s.label.toLowerCase())).size === body.sizes.length &&
    new Set(body.sizes.filter((s) => s.id).map((s) => s.id)).size === body.sizes.filter((s) => s.id).length;
  if (sizesOk) v.sizes = body.sizes.map((s) => ({ id: s.id, label: s.label.trim(), stock: s.stock }));
  else bad.push('sizes');

  return bad.length ? { ok: false, fields: bad } : { ok: true, value: v };
}

export function validateStatusBody(body, statuses) {
  if (!isPlain(body) || !exactKeys(body, ['status'])) return { ok: false };
  if (typeof body.status !== 'string' || !statuses.includes(body.status)) return { ok: false };
  return { ok: true, value: { status: body.status } };
}

// Query strings are plain strings (query parser is "simple"). Unknown keys rejected.
export function validateListQuery(query, { statuses = null, withSearch = false } = {}) {
  if (!isPlain(query)) return { ok: false };
  const allowed = ['page', 'limit', 'status', ...(withSearch ? ['q'] : [])];
  if (!Object.keys(query).every((k) => allowed.includes(k))) return { ok: false };
  if (!Object.values(query).every((x) => typeof x === 'string')) return { ok: false };

  const page = query.page === undefined ? 1 : /^\d{1,3}$/.test(query.page) ? Number(query.page) : 0;
  const limit = query.limit === undefined ? 20 : /^\d{1,2}$/.test(query.limit) ? Number(query.limit) : 0;
  if (page < 1 || page > 500 || limit < 1 || limit > 50) return { ok: false };

  let status = null;
  if (query.status !== undefined && query.status !== 'all') {
    if (!statuses || !statuses.includes(query.status)) return { ok: false };
    status = query.status;
  }
  const q = query.q === undefined ? '' : query.q.trim();
  if (q.length > 60 || !SAFE.test(q)) return { ok: false };

  return { ok: true, value: { page, limit, status, q } };
}
