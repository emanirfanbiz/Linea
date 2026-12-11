import { Router } from 'express';
import { Product } from '../models/Product.js';
import { CATEGORIES } from '../config/constants.js';
import { hasNoQuery } from '../validators/index.js';

const router = Router();

// GET /api/categories -> the four categories with live product counts
router.get('/', async (req, res, next) => {
  try {
    if (!hasNoQuery(req.query)) return res.status(400).json({ error: 'Invalid request' });

    const rows = await Product.aggregate([
      { $match: { archived: false } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const counts = Object.fromEntries(rows.map((r) => [r._id, r.count]));

    res.json({
      items: CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, count: counts[c.slug] ?? 0 })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;