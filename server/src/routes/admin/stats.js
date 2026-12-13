import { Router } from 'express';
import { Order } from '../../models/Order.js';
import { Product } from '../../models/Product.js';

const router = Router();
const COUNTED = ['PAID', 'SHIPPED', 'DELIVERED']; // orders that count as revenue

router.get('/', async (_req, res, next) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    const [byStatus, revenue, days, byArchived, lowStock] = await Promise.all([
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { status: { $in: COUNTED } } },
        { $group: { _id: null, totalCents: { $sum: '$totalCents' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { status: { $in: COUNTED }, createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
            revenueCents: { $sum: '$totalCents' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Product.aggregate([{ $group: { _id: '$archived', count: { $sum: 1 } } }]),
      Product.aggregate([
        { $match: { archived: false } },
        { $unwind: '$sizes' },
        { $match: { 'sizes.stock': { $lte: 3 } } },
        { $sort: { 'sizes.stock': 1, name: 1 } },
        { $limit: 10 },
        { $project: { _id: 0, id: { $toString: '$_id' }, name: 1, size: '$sizes.label', stock: '$sizes.stock' } },
      ]),
    ]);

    res.json({
      ordersByStatus: Object.fromEntries(byStatus.map((r) => [r._id, r.count])),
      paidOrders: revenue[0]?.count ?? 0,
      revenueCents: revenue[0]?.totalCents ?? 0,
      lastSevenDays: days.map((d) => ({ day: d._id, orders: d.count, revenueCents: d.revenueCents })),
      products: {
        active: byArchived.find((r) => r._id === false)?.count ?? 0,
        archived: byArchived.find((r) => r._id === true)?.count ?? 0,
      },
      lowStock,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
