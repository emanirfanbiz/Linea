import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { getOrderByToken, isToken, toPublicOrder } from '../services/orders.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests' },
});

// GET /api/orders/:token. Looked up by the random token, never by order number.
router.get('/:token', limiter, async (req, res, next) => {
  try {
    if (!isToken(req.params.token)) return res.status(404).json({ error: 'Not found' });
    const order = await getOrderByToken(req.params.token);
    if (!order) return res.status(404).json({ error: 'Not found' });
    res.set('Cache-Control', 'no-store');
    res.json(toPublicOrder(order));
  } catch (err) {
    next(err);
  }
});

export default router;
