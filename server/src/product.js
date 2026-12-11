import { MATERIALS } from '../config/constants.js';

const LOW_STOCK_AT = 3;

// The only shape the public API ever returns. Fields not listed here
// (archived, __v, timestamps) never leave the server.
export function toPublicProduct(p) {
  const sizes = (p.sizes || []).map((s) => ({
    id: String(s._id),
    label: s.label,
    stock: s.stock,
  }));
  const totalStock = sizes.reduce((sum, s) => sum + s.stock, 0);
  const compareAt = p.compareAtCents ?? null;

  return {
    id: String(p._id),
    slug: p.slug,
    name: p.name,
    category: p.category,
    description: p.description,
    material: p.material,
    materialLabel: MATERIALS[p.material] ?? p.material,
    stone: p.stone,
    color: p.color,
    priceCents: p.priceCents,
    compareAtCents: compareAt,
    onSale: compareAt !== null && compareAt > p.priceCents,
    badge: p.badge ?? null,
    featured: Boolean(p.featured),
    images: p.images,
    thumb: p.thumb,
    sizes,
    inStock: totalStock > 0,
    lowStock: totalStock > 0 && totalStock <= LOW_STOCK_AT,
    photoCredit: {
      photographer: p.photoCredit?.photographer ?? '',
      unsplashId: p.photoCredit?.unsplashId ?? '',
    },
  };
}