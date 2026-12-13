import { Router } from 'express';
import { Product } from '../models/Product.js';
import { toPublicProduct } from '../serializers/product.js';
import { validateProductQuery, validateSlug, hasNoQuery } from '../validators/index.js';

const router = Router();

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  top: { featured: -1, rank: 1, _id: 1 },
  'price-asc': { priceCents: 1, _id: 1 },
  'price-desc': { priceCents: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

// Input here is ALREADY validated: plain strings, whitelisted values, whole numbers.
function buildFilter(q) {
  const filter = { archived: false };

  if (q.category) filter.category = { $in: q.category };
  if (q.material) filter.material = { $in: q.material };
  if (q.color) filter.color = { $in: q.color };
  if (q.stone) filter.stone = { $in: q.stone };
  if (q.featured) filter.featured = true;

  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    filter.priceCents = {};
    if (q.minPrice !== undefined) filter.priceCents.$gte = q.minPrice * 100;
    if (q.maxPrice !== undefined) filter.priceCents.$lte = q.maxPrice * 100;
  }

  // Search: every word must appear in the name, description, stone, material
  // or category. Words are regex-escaped, so input can never act as a pattern.
  if (q.q) {
    const words = q.q.split(/\s+/).slice(0, 5);
    filter.$and = words.map((word) => {
      const rx = new RegExp(escapeRegex(word), 'i');
      return { $or: [{ name: rx }, { description: rx }, { stone: rx }, { material: rx }, { category: rx }] };
    });
  }

  // "size=7" means: has size 7 AND it is in stock. "availability=in-stock"
  // means: at least one size in stock.
  const sizeMatch = {};
  if (q.size) sizeMatch.label = { $in: q.size };
  if (q.size || q.availability === 'in-stock') sizeMatch.stock = { $gt: 0 };
  if (Object.keys(sizeMatch).length > 0) filter.sizes = { $elemMatch: sizeMatch };

  return filter;
}

// GET /api/products?category=rings&sort=price-asc&limit=12&page=1 ...
router.get('/', async (req, res, next) => {
  try {
    const parsed = validateProductQuery(req.query);
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request' });

    const q = parsed.value;
    const filter = buildFilter(q);

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort(SORTS[q.sort])
        .skip((q.page - 1) * q.limit)
        .limit(q.limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      items: items.map(toPublicProduct),
      total,
      page: q.page,
      limit: q.limit,
      pages: Math.ceil(total / q.limit),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:slug
router.get('/:slug', async (req, res, next) => {
  try {
    const slug = validateSlug(req.params.slug);
    if (!slug.ok || !hasNoQuery(req.query)) {
      return res.status(400).json({ error: 'Invalid request' });
    }

    const product = await Product.findOne({ slug: slug.value, archived: false }).lean();
    if (!product) return res.status(404).json({ error: 'Not found' });

    res.json({ item: toPublicProduct(product) });
  } catch (err) {
    next(err);
  }
});

export default router;
