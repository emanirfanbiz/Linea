// Bag logic with no React in it. The bag stores ONLY ids and quantity.
// Names, prices, photos and stock always come from POST /api/cart/validate.

export const CART_KEY = 'linea.cart.v1';
export const MAX_LINES = 20;
export const MAX_QTY = 10;
const ID_RE = /^[a-f0-9]{24}$/;

export const lineKey = (line) => `${line.productId}:${line.variantId}`;
export const countItems = (items) => items.reduce((n, l) => n + l.quantity, 0);

// Anything read from storage or built from user input goes through here:
// bad lines are dropped, duplicates merged, quantities clamped.
export function sanitizeItems(raw) {
  if (!Array.isArray(raw)) return [];
  const merged = new Map();
  for (const line of raw) {
    if (!line || typeof line !== 'object') continue;
    const { productId, variantId } = line;
    if (typeof productId !== 'string' || !ID_RE.test(productId)) continue;
    if (typeof variantId !== 'string' || !ID_RE.test(variantId)) continue;
    const quantity = Number(line.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) continue;
    const key = `${productId}:${variantId}`;
    const total = Math.min(MAX_QTY, (merged.get(key)?.quantity ?? 0) + quantity);
    merged.set(key, { productId, variantId, quantity: total });
  }
  return [...merged.values()].slice(0, MAX_LINES);
}

export function loadItems() {
  try {
    return sanitizeItems(JSON.parse(window.localStorage.getItem(CART_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export function saveItems(items) {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    /* storage full or blocked: the bag still works for this visit */
  }
}

export function cartReducer(state, action) {
  switch (action.type) {
    case 'add':
      return {
        items: sanitizeItems([
          ...state.items,
          { productId: action.productId, variantId: action.variantId, quantity: action.quantity },
        ]),
      };
    case 'setQuantity': {
      const quantity = Math.min(MAX_QTY, Math.floor(Number(action.quantity)));
      if (!(quantity >= 1)) return { items: state.items.filter((l) => lineKey(l) !== action.key) };
      return { items: state.items.map((l) => (lineKey(l) === action.key ? { ...l, quantity } : l)) };
    }
    case 'remove':
      return { items: state.items.filter((l) => lineKey(l) !== action.key) };
    case 'applyServer': {
      // Server said: drop these lines, lower these quantities. Never raises a quantity.
      const gone = new Set(action.removedKeys);
      return {
        items: state.items
          .filter((l) => !gone.has(lineKey(l)))
          .map((l) => {
            const q = action.quantities[lineKey(l)];
            return Number.isInteger(q) && q >= 1 && q < l.quantity ? { ...l, quantity: q } : l;
          }),
      };
    }
    case 'replace':
      return { items: sanitizeItems(action.items) };
    case 'clear':
      return { items: [] };
    default:
      return state;
  }
}

// For the free-shipping bar in the drawer.
export function freeShipping(subtotalCents, thresholdCents) {
  const remainingCents = Math.max(0, thresholdCents - subtotalCents);
  const ratio = thresholdCents > 0 ? Math.min(1, subtotalCents / thresholdCents) : 1;
  return { remainingCents, ratio, free: remainingCents === 0 };
}
