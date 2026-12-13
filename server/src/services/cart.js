import { CART, MATERIALS } from '../config/constants.js';

// Turns cart lines (already validated) plus the matching products from the
// database into the response for POST /api/cart/validate.
// Every price, name, image and stock number comes from `products`, never from
// the request. Pure function: no database access, easy to test.
export function priceCart(items, products) {
  const byId = new Map(products.map((p) => [String(p._id), p]));
  const lines = [];
  const removed = [];

  for (const item of items) {
    const product = byId.get(item.productId);
    const size = product?.sizes?.find((s) => String(s._id) === item.variantId);

    if (!product || !size) {
      removed.push({ productId: item.productId, variantId: item.variantId, reason: 'unavailable' });
      continue;
    }
    if (size.stock <= 0) {
      removed.push({ productId: item.productId, variantId: item.variantId, reason: 'sold_out' });
      continue;
    }

    const quantity = Math.min(item.quantity, size.stock, CART.maxQuantity);
    lines.push({
      productId: item.productId,
      variantId: item.variantId,
      slug: product.slug,
      name: product.name,
      image: product.thumb || product.images?.[0] || '',
      category: product.category,
      materialLabel: MATERIALS[product.material] ?? '',
      sizeLabel: size.label,
      priceCents: product.priceCents,
      compareAtCents: product.compareAtCents ?? null,
      stock: size.stock,
      quantity,
      adjusted: quantity !== item.quantity,
    });
  }

  const subtotalCents = lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0);
  return {
    items: lines,
    removed,
    subtotalCents,
    freeShippingThresholdCents: CART.freeShippingThresholdCents,
  };
}
