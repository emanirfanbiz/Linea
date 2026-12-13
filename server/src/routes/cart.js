import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { Product } from '../models/Product.js';
import { validateCartBody } from '../validators/index.js';
import { priceCart } from '../services/cart.js';
import { CART } from '../config/constants.js';

const router = Router();

// The bag is checked often (every change), so this is looser than login,
// but still bounded. Counters are per serverless instance (see progress notes).
const cartLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests' },
});

// POST /api/cart/validate  { items: [{ productId, variantId, quantity }] }
// Read-only. It never reserves stock; checkout re-checks everything (Phase 7).
router.post('/validate', cartLimiter, async (req, res, next) => {
  try {
    const parsed = validateCartBody(req.body);
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request' });

    const { items } = parsed.value;
    if (items.length === 0) {
      return res.json({
        items: [],
        removed: [],
        subtotalCents: 0,
        freeShippingThresholdCents: CART.freeShippingThresholdCents,
      });
    }

    // Ids are validated 24-char hex strings, so this is safe to cast.
    const productIds = [...new Set(items.map((i) => i.productId))];
    const products = await Product.find({ _id: { $in: productIds }, archived: false }).lean();

    res.json(priceCart(items, products));
  } catch (err) {
    next(err);
  }
});

export default router;
