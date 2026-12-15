import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validateCheckoutBody } from '../validators/checkout.js';
import { provider } from '../payments/index.js';
import {
  applyPaymentEvent,
  cancelOrder,
  createOrder,
  getOrderByToken,
  isToken,
} from '../services/orders.js';
import { dbRateLimit } from '../middleware/dbRateLimit.js';
const createDbLimit = dbRateLimit({ name: 'checkout', windowMs: 15 * 60 * 1000, max: 10 });

const router = Router();

const limit = (windowMs, max) =>
  rateLimit({ windowMs, limit: max, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many requests' } });

const createLimiter = limit(15 * 60 * 1000, 10); // counters are per serverless instance
const actionLimiter = limit(60 * 1000, 20);

// POST /api/checkout  { items: [...], customer: {...} }  ->  { token, number }
router.post('/',createDbLimit, createLimiter, async (req, res, next) => {
  try {
    const parsed = validateCheckoutBody(req.body);
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request', fields: parsed.fields });

    const result = await createOrder(parsed.value);
    if (!result.ok) return res.status(409).json({ error: 'Cart changed', code: result.code });

    res.status(201).json({ token: result.order.token, number: result.order.number });
  } catch (err) {
    next(err);
  }
});

// DEMO ONLY. With a real gateway this route is deleted: the gateway calls the
// webhook itself. Here the server plays the gateway, so the browser can never
// forge a "paid" event: it only asks, and the server signs and verifies it.
router.post('/:token/demo-pay', actionLimiter, async (req, res, next) => {
  try {
    if (!isToken(req.params.token)) return res.status(404).json({ error: 'Not found' });
    const order = await getOrderByToken(req.params.token);
    if (!order) return res.status(404).json({ error: 'Not found' });

    if (order.status === 'PENDING') {
      const { body, signature } = provider.buildSignedEvent(order);
      const event = provider.verifyEvent(body, signature);
      if (event) await applyPaymentEvent(event);
    }

    const fresh = await getOrderByToken(req.params.token);
    res.json({ status: fresh.status });
  } catch (err) {
    next(err);
  }
});

// POST /api/checkout/:token/cancel  gives the held stock back
router.post('/:token/cancel', actionLimiter, async (req, res, next) => {
  try {
    if (!isToken(req.params.token)) return res.status(404).json({ error: 'Not found' });
    const order = await cancelOrder(req.params.token);
    if (!order) return res.status(404).json({ error: 'Not found' });
    res.json({ status: order.status });
  } catch (err) {
    next(err);
  }
});

export default router;
