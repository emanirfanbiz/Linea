import { Router } from 'express';
import { env } from '../../config/env.js';
import { IMAGE_SETS } from '../../data/imageSets.js';
import { MATERIALS } from '../../config/constants.js';
import { COOKIE_NAME, clearSessionCookie, destroySession, readCookie } from '../../services/adminAuth.js';
import productsRouter, { adminContext } from './products.js';
import ordersRouter from './orders.js';
import statsRouter from './stats.js';

// Everything in here sits behind requireAdmin (see app.js). No exceptions.
const router = Router();

router.get('/me', (_req, res) => res.json({ email: env.ADMIN_EMAIL }));

router.post('/logout', async (req, res, next) => {
  try {
    await destroySession(readCookie(req, COOKIE_NAME)); // really revokes the session
    clearSessionCookie(res);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Option lists for the product form.
router.get('/meta', (_req, res) => {
  const ctx = adminContext();
  res.json({
    categories: ctx.categories,
    materials: ctx.materials.map((slug) => ({ slug, label: MATERIALS?.[slug] ?? slug })),
    colors: ctx.colors,
    badges: ctx.badges,
    photoSets: IMAGE_SETS.map(({ set, category, name, thumb }) => ({ set, category, name, thumb })),
  });
});

router.use('/stats', statsRouter);
router.use('/products', productsRouter);
router.use('/orders', ordersRouter);

export default router;
