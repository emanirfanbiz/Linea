import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { CART } from '../config/constants.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { nextOrderNumber } from '../models/Counter.js';
import { priceCart } from './cart.js';
import { provider } from '../payments/index.js';

export const FLAT_SHIPPING_CENTS = 800;
export const shippingFor = (subtotalCents) =>
  subtotalCents >= CART.freeShippingThresholdCents ? 0 : FLAT_SHIPPING_CENTS;

export const isToken = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);
export const isReference = (v) => typeof v === 'string' && /^demo_[a-f0-9]{32}$/.test(v);

// ---- stock -----------------------------------------------------------------

// One atomic update: it only succeeds if enough stock is left AND the price is
// still the one we snapshotted. Two buyers can never both take the last piece.
async function takeStock(line) {
  const res = await Product.updateOne(
    {
      _id: line.productId,
      archived: false,
      priceCents: line.priceCents,
      sizes: { $elemMatch: { _id: line.variantId, stock: { $gte: line.quantity } } },
    },
    { $inc: { 'sizes.$.stock': -line.quantity } }
  );
  return res.modifiedCount === 1;
}

async function returnStock(line) {
  await Product.updateOne(
    { _id: line.productId, 'sizes._id': line.variantId },
    { $inc: { 'sizes.$.stock': line.quantity } }
  );
}

// Flips a line's "reserved" flag only if it currently has the opposite value.
async function setReserved(orderId, lineId, value) {
  const res = await Order.updateOne(
    { _id: orderId, lines: { $elemMatch: { _id: lineId, reserved: !value } } },
    { $set: { 'lines.$.reserved': value } }
  );
  return res.modifiedCount === 1;
}

// The flag is flipped FIRST, so racing requests can never restock a line twice.
// If the process dies between the two steps, stock is lost (safe), never invented.
async function restockOrder(orderId, lines) {
  for (const line of lines) {
    if (await setReserved(orderId, line._id, false)) await returnStock(line);
  }
}

// ---- expiry (no timers on serverless: run lazily) ---------------------------

async function expireOne(order) {
  const won = await Order.updateOne({ _id: order._id, status: 'PENDING' }, { $set: { status: 'EXPIRED' } });
  if (won.modifiedCount === 1) await restockOrder(order._id, order.lines);
}

export async function expireStaleOrders(limit = 20) {
  const stale = await Order.find({ status: 'PENDING', expiresAt: { $lte: new Date() } })
    .limit(limit)
    .select('_id lines')
    .lean();
  for (const order of stale) await expireOne(order);

  // Recovery: an expired or cancelled order that still holds stock (crash mid-way).
  const leftovers = await Order.find({ status: { $in: ['EXPIRED', 'CANCELLED'] }, 'lines.reserved': true })
    .limit(limit)
    .select('_id lines')
    .lean();
  for (const order of leftovers) await restockOrder(order._id, order.lines);
}

export async function getOrderByToken(token) {
  let order = await Order.findOne({ token }).lean();
  if (order && order.status === 'PENDING' && order.expiresAt <= new Date()) {
    await expireOne(order);
    order = await Order.findOne({ token }).lean();
  }
  return order;
}

// ---- checkout ---------------------------------------------------------------

export async function createOrder({ items, customer }) {
  await expireStaleOrders();

  const productIds = [...new Set(items.map((i) => i.productId))];
  const products = await Product.find({ _id: { $in: productIds }, archived: false }).lean();
  const priced = priceCart(items, products);

  // Anything removed or lowered means the browser's bag is out of date.
  if (priced.items.length === 0 || priced.removed.length > 0 || priced.items.some((l) => l.adjusted)) {
    return { ok: false, code: 'cart_changed' };
  }

  const subtotalCents = priced.subtotalCents;
  const shippingCents = shippingFor(subtotalCents);

  // The order is written BEFORE any stock moves, so a crash leaves a PENDING
  // order that the expiry sweep cleans up.
  const order = await Order.create({
    number: await nextOrderNumber(),
    token: crypto.randomBytes(32).toString('base64url'),
    status: 'PENDING',
    email: customer.email,
    firstName: customer.firstName,
    lastName: customer.lastName,
    address1: customer.address1,
    address2: customer.address2,
    city: customer.city,
    state: customer.state,
    postalCode: customer.postalCode,
    country: 'US',
    phone: customer.phone,
    lines: priced.items.map((l) => ({
      productId: l.productId,
      variantId: l.variantId,
      slug: l.slug,
      name: l.name,
      image: l.image,
      materialLabel: l.materialLabel,
      sizeLabel: l.sizeLabel,
      priceCents: l.priceCents,
      quantity: l.quantity,
      reserved: false,
    })),
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    paymentRef: provider.newReference(),
    expiresAt: new Date(Date.now() + env.ORDER_TTL_MINUTES * 60 * 1000),
  });

  for (const line of order.lines) {
    if (!(await takeStock(line))) {
      // Undo: cancel the order and give back every line already taken.
      await Order.updateOne({ _id: order._id, status: 'PENDING' }, { $set: { status: 'CANCELLED' } });
      await restockOrder(order._id, order.lines);
      return { ok: false, code: 'cart_changed' };
    }
    await setReserved(order._id, line._id, true);
  }

  return { ok: true, order };
}

export async function cancelOrder(token) {
  const order = await Order.findOneAndUpdate(
    { token, status: 'PENDING' },
    { $set: { status: 'CANCELLED' } },
    { new: true }
  ).lean();
  if (order) await restockOrder(order._id, order.lines);
  return getOrderByToken(token);
}

// ---- payment events -----------------------------------------------------------

// Idempotent: only a PENDING, unexpired order with the matching payment
// reference can become PAID. A replay finds nothing to update and changes nothing.
export async function applyPaymentEvent(event) {
  if (event.type !== 'payment.succeeded') return { applied: false };
  const now = new Date();
  const res = await Order.updateOne(
    { token: event.orderToken, paymentRef: event.reference, status: 'PENDING', expiresAt: { $gt: now } },
    { $set: { status: 'PAID', paidAt: now } }
  );
  if (res.modifiedCount !== 1) {
    await getOrderByToken(event.orderToken); // lets a late payment expire the order properly
    return { applied: false };
  }
  return { applied: true };
}

// What the browser may see. No address, no email, no payment reference.
export function toPublicOrder(order) {
  return {
    number: order.number,
    status: order.status,
    firstName: order.firstName,
    lines: order.lines.map((l) => ({
      slug: l.slug,
      name: l.name,
      image: l.image,
      materialLabel: l.materialLabel,
      sizeLabel: l.sizeLabel,
      priceCents: l.priceCents,
      quantity: l.quantity,
    })),
    subtotalCents: order.subtotalCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    expiresAt: order.expiresAt,
    paidAt: order.paidAt,
  };
}
