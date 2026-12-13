// Catalog constants shared by the model, validators, routes and seed script.
// Change them here only. Nothing in this file is secret.

export const CATEGORIES = Object.freeze([
  { slug: 'rings', name: 'Rings' },
  { slug: 'bracelets', name: 'Bracelets' },
  { slug: 'necklaces', name: 'Necklaces' },
  { slug: 'earrings', name: 'Earrings' },
]);
export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

// slug (stored in the database and used in URLs) -> label shown to people
export const MATERIALS = Object.freeze({
  '18k-gold-vermeil': '18k Gold Vermeil',
  '14k-gold-vermeil': '14k Gold Vermeil',
  'sterling-silver-925': 'Sterling Silver 925',
  'gold-plated-steel': 'Gold Plated Steel',
  'gold-silver-plated': 'Gold & Silver Plated',
});
export const MATERIAL_SLUGS = Object.keys(MATERIALS);

export const COLORS = Object.freeze(['silver', 'gold', 'rose-gold']);
export const BADGES = Object.freeze(['trending', 'best-seller', 'new-in']);
export const SORT_KEYS = Object.freeze(['top', 'price-asc', 'price-desc', 'newest']);

export const LIMITS = Object.freeze({
  defaultLimit: 12,
  maxLimit: 48,
  maxPage: 100,
  maxPriceDollars: 100000,
});

// Shopping bag limits. The free-shipping threshold is returned by the cart
// endpoint so the client never hard-codes it.
export const CART = Object.freeze({
  maxLines: 20,
  maxQuantity: 10,
  freeShippingThresholdCents: 10000,
});
