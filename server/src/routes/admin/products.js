import { Router } from 'express';
import { Product } from '../../models/Product.js';
import { CATEGORY_SLUGS, MATERIAL_SLUGS, COLORS, BADGES } from '../../config/constants.js';
import { IMAGE_SETS } from '../../data/imageSets.js';
import { isId, validateListQuery, validateProductBody } from '../../validators/admin.js';

const router = Router();

export const adminContext = () => ({
  categories: [...CATEGORY_SLUGS],
  materials: [...MATERIAL_SLUGS],
  colors: [...COLORS],
  badges: [...BADGES].filter(Boolean),
  photoSets: new Set(IMAGE_SETS.map((s) => s.set)),
});

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const stockOf = (p) => (p.sizes ?? []).reduce((n, s) => n + (s.stock || 0), 0);

const summary = (p) => ({
  id: String(p._id),
  name: p.name,
  slug: p.slug,
  category: p.category,
  priceCents: p.priceCents,
  featured: p.featured,
  archived: p.archived,
  thumb: p.thumb || p.images?.[0] || '',
  stock: stockOf(p),
  sizeCount: (p.sizes ?? []).length,
});

const full = (p) => ({
  ...summary(p),
  description: p.description,
  material: p.material,
  stone: p.stone,
  color: p.color,
  compareAtCents: p.compareAtCents ?? null,
  badge: p.badge ?? null,
  rank: p.rank,
  images: p.images,
  photoSet: IMAGE_SETS.find((s) => s.images[0] === p.images?.[0])?.set ?? null,
  sizes: (p.sizes ?? []).map((s) => ({ id: String(s._id), label: s.label, stock: s.stock })),
});

// GET /api/admin/products?q=&status=active|archived|all&page=&limit=
router.get('/', async (req, res, next) => {
  try {
    const parsed = validateListQuery(req.query, { statuses: ['active', 'archived'], withSearch: true });
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request' });
    const { page, limit, status, q } = parsed.value;

    const filter = {};
    if (status === 'archived') filter.archived = true;
    else if (req.query.status !== 'all') filter.archived = false; // default and "active"
    if (q) {
      const re = new RegExp(escapeRegExp(q), 'i');
      filter.$or = [{ name: re }, { slug: re }];
    }

    const [items, total] = await Promise.all([
      Product.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ items: items.map(summary), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ error: 'Not found' });
    res.json(full(product));
  } catch (err) {
    next(err);
  }
});

const slugTaken = (res) => res.status(409).json({ error: 'Slug already in use', fields: ['slug'] });

router.post('/', async (req, res, next) => {
  try {
    const parsed = validateProductBody(req.body, adminContext(), { creating: true });
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request', fields: parsed.fields });
    const v = parsed.value;
    const set = IMAGE_SETS.find((s) => s.set === v.photoSet);

    try {
      const created = await Product.create({
        name: v.name,
        slug: v.slug,
        category: v.category,
        description: v.description,
        material: v.material,
        stone: v.stone,
        color: v.color,
        priceCents: v.priceCents,
        compareAtCents: v.compareAtCents,
        badge: v.badge,
        featured: v.featured,
        rank: v.rank,
        images: set.images,
        thumb: set.thumb,
        sizes: v.sizes.map((s) => ({ label: s.label, stock: s.stock })),
        archived: false,
      });
      res.status(201).json(full(created.toObject()));
    } catch (err) {
      if (err?.code === 11000) return slugTaken(res);
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

// PUT replaces all editable fields. Existing sizes keep their id (the cart's
// variantId); sizes missing from the body are removed.
router.put('/:id', async (req, res, next) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const parsed = validateProductBody(req.body, adminContext(), { creating: false });
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request', fields: parsed.fields });
    const v = parsed.value;

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Not found' });

    const known = new Set(product.sizes.map((s) => String(s._id)));
    if (v.sizes.some((s) => s.id && !known.has(s.id))) {
      return res.status(400).json({ error: 'Invalid request', fields: ['sizes'] });
    }

    product.set({
      name: v.name,
      slug: v.slug,
      category: v.category,
      description: v.description,
      material: v.material,
      stone: v.stone,
      color: v.color,
      priceCents: v.priceCents,
      compareAtCents: v.compareAtCents,
      badge: v.badge,
      featured: v.featured,
      rank: v.rank,
      sizes: v.sizes.map((s) => (s.id ? { _id: s.id, label: s.label, stock: s.stock } : { label: s.label, stock: s.stock })),
    });
    if (v.photoSet) {
      const set = IMAGE_SETS.find((s) => s.set === v.photoSet);
      product.images = set.images;
      product.thumb = set.thumb;
    }

    try {
      await product.save();
    } catch (err) {
      if (err?.code === 11000) return slugTaken(res);
      throw err;
    }
    res.json(full(product.toObject()));
  } catch (err) {
    next(err);
  }
});

// Archive, never delete: the product disappears from the shop and from bags.
for (const [action, archived] of [['archive', true], ['restore', false]]) {
  router.post(`/:id/${action}`, async (req, res, next) => {
    try {
      if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found' });
      const result = await Product.updateOne({ _id: req.params.id }, { $set: { archived } });
      if (result.matchedCount !== 1) return res.status(404).json({ error: 'Not found' });
      res.json({ archived });
    } catch (err) {
      next(err);
    }
  });
}

export default router;
