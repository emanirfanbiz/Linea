import { validateCartBody } from './index.js';
import { US_STATE_CODES } from '../config/usStates.js';

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const SAFE = /^[^<>\u0000-\u001f\u007f]*$/; // no angle brackets, no control characters
const NAME = /^[\p{L}][\p{L} .'’-]*$/u;

const RULES = {
  email: { min: 5, max: 120, test: (s) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(s) },
  firstName: { min: 1, max: 50, test: (s) => NAME.test(s) },
  lastName: { min: 1, max: 50, test: (s) => NAME.test(s) },
  address1: { min: 3, max: 100, test: (s) => SAFE.test(s) },
  address2: { min: 0, max: 100, test: (s) => SAFE.test(s) },
  city: { min: 2, max: 60, test: (s) => NAME.test(s) },
  state: { min: 2, max: 2, test: (s) => US_STATE_CODES.includes(s) },
  postalCode: { min: 5, max: 10, test: (s) => /^\d{5}(-\d{4})?$/.test(s) },
  phone: {
    min: 0,
    max: 20,
    test: (s) => s === '' || (/^[0-9+()\-. ]+$/.test(s) && s.replace(/\D/g, '').length >= 7),
  },
};
const FIELD_NAMES = Object.keys(RULES);

// Body must be exactly { items, customer } and customer must have exactly the
// fields above. Unknown keys and non-string values are rejected. Country is
// never accepted from the browser (US only).
export function validateCheckoutBody(body) {
  if (!isPlain(body)) return { ok: false, fields: [] };
  const keys = Object.keys(body);
  if (keys.length !== 2 || !keys.includes('items') || !keys.includes('customer')) {
    return { ok: false, fields: [] };
  }

  const bad = [];
  const cart = validateCartBody({ items: body.items });
  if (!cart.ok || cart.value.items.length === 0) bad.push('items');

  if (!isPlain(body.customer)) return { ok: false, fields: bad };
  const customerKeys = Object.keys(body.customer);
  if (customerKeys.length !== FIELD_NAMES.length || !FIELD_NAMES.every((k) => customerKeys.includes(k))) {
    return { ok: false, fields: bad };
  }

  const customer = {};
  for (const name of FIELD_NAMES) {
    const raw = body.customer[name];
    if (typeof raw !== 'string') {
      bad.push(name);
      continue;
    }
    const value = name === 'email' ? raw.trim().toLowerCase() : raw.trim();
    const rule = RULES[name];
    if (value.length < rule.min || value.length > rule.max || !rule.test(value)) {
      bad.push(name);
      continue;
    }
    customer[name] = value;
  }

  if (bad.length > 0) return { ok: false, fields: bad };
  return { ok: true, value: { items: cart.value.items, customer } };
}
