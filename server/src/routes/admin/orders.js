import { Router } from 'express';
import { Order } from '../../models/Order.js';
import { cancelOrder } from '../../services/orders.js';
import { isId, validateListQuery, validateStatusBody } from '../../validators/admin.js';

const router = Router();

// Allowed status changes. Each one is applied with a conditional update, so two
// admins clicking at once cannot both win.
export const NEXT = {
  PENDING: ['CANCELLED'],
  PAID: ['SHIPPED', 'REFUNDED'],
  SHIPPED: ['DELIVERED', 'REFUNDED'],
  DELIVERED: ['REFUNDED'],
  EXPIRED: [],
  CANCELLED: [],
  REFUNDED: [],
};
export const STATUSES = Object.keys(NEXT);

const summary = (o) => ({
  id: String(o._id),
  number: o.number,
  status: o.status,
  email: o.email,
  name: `${o.firstName} ${o.lastName}`,
  totalCents: o.totalCents,
  createdAt: o.createdAt,
});

// Never includes the lookup token or the payment reference.
const detail = (o) => ({
  ...summary(o),
  phone: o.phone,
  address: { line1: o.address1, line2: o.address2, city: o.city, state: o.state, postalCode: o.postalCode, country: o.country },
  lines: o.lines.map((l) => ({
    slug: l.slug,
    name: l.name,
    image: l.image,
    materialLabel: l.materialLabel,
    sizeLabel: l.sizeLabel,
    priceCents: l.priceCents,
    quantity: l.quantity,
  })),
  subtotalCents: o.subtotalCents,
  shippingCents: o.shippingCents,
  paidAt: o.paidAt,
  shippedAt: o.shippedAt ?? null,
  deliveredAt: o.deliveredAt ?? null,
  expiresAt: o.expiresAt,
  allowedNext: NEXT[o.status] ?? [],
});

router.get('/', async (req, res, next) => {
  try {
    const parsed = validateListQuery(req.query, { statuses: STATUSES });
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request' });
    const { page, limit, status } = parsed.value;
    const filter = status ? { status } : {};

    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Order.countDocuments(filter),
    ]);
    res.json({ items: items.map(summary), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)), statuses: STATUSES });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ error: 'Not found' });
    res.json(detail(order));
  } catch (err) {
    next(err);
  }
});

router.post('/:id/status', async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const parsed = validateStatusBody(req.body, STATUSES);
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request' });
    const to = parsed.value.status;

    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ error: 'Not found' });
    if (!(NEXT[order.status] ?? []).includes(to)) return res.status(409).json({ error: 'Change not allowed' });

    if (to === 'CANCELLED') {
      await cancelOrder(order.token); // releases the held stock exactly once
    } else {
      const set = { status: to };
      if (to === 'SHIPPED') set.shippedAt = new Date();
      if (to === 'DELIVERED') set.deliveredAt = new Date();
      const result = await Order.updateOne({ _id: order._id, status: order.status }, { $set: set });
      if (result.modifiedCount !== 1) return res.status(409).json({ error: 'Change not allowed' });
    }

    const fresh = await Order.findById(order._id).lean();
    res.json(detail(fresh));
  } catch (err) {
    next(err);
  }
});

export default router;
