import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { provider } from '../payments/index.js';
import { applyPaymentEvent, isReference, isToken } from '../services/orders.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests' },
});

// Raw body is required: the signature covers the exact bytes that were sent.
router.post('/payment', limiter, express.raw({ type: 'application/json', limit: '4kb' }), async (req, res, next) => {
  try {
    if (!Buffer.isBuffer(req.body)) return res.status(400).json({ error: 'Invalid request' });

    const event = provider.verifyEvent(req.body.toString('utf8'), req.get('x-linea-signature'));
    if (!event) return res.status(400).json({ error: 'Invalid signature' });

    if (
      typeof event !== 'object' ||
      typeof event.type !== 'string' ||
      !isToken(event.orderToken) ||
      !isReference(event.reference)
    ) {
      return res.status(400).json({ error: 'Invalid request' });
    }

    const result = await applyPaymentEvent(event);
    res.json({ received: true, applied: result.applied });
  } catch (err) {
    next(err);
  }
});

export default router;
