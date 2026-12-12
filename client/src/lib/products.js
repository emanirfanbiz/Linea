import { detailLine } from './catalog.js';

export function normalizeProduct(p) {
  const images = (p.images ?? [])
    .map((i) => (typeof i === 'string' ? i : i?.src ?? i?.url))
    .filter(Boolean);
  const stock = Array.isArray(p.sizes)
    ? p.sizes.reduce((n, s) => n + (Number(s.stock) || 0), 0)
    : null;
  // Readable labels from the API (materialLabel, stone label), not the raw slugs.
  const detail = detailLine({ materialLabel: p.materialLabel ?? '', stone: p.stone ?? 'none' });
  return {
    id: p.id ?? p._id ?? p.slug,
    slug: p.slug,
    name: p.name ?? '',
    priceCents: p.priceCents ?? 0,
    compareAtCents: p.compareAtCents ?? null,
    images,
    detail,
    stock,
  };
}

export function normalizeCategories(data) {
  const list = Array.isArray(data) ? data : data?.items ?? data?.categories ?? [];
  const counts = {};
  for (const c of list) {
    const slug = c.slug ?? c.id ?? String(c.name ?? '').toLowerCase();
    counts[slug] = c.count ?? c.total ?? c.products ?? 0;
  }
  return counts;
}

export function formatPrice(cents) {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
  }).format(dollars);
}
