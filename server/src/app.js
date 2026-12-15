import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { withDb } from './db/connect.js';
import categoriesRouter from './routes/categories.js';
import productsRouter from './routes/products.js';
import cartRouter from './routes/cart.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import checkoutRouter from './routes/checkout.js';
import ordersRouter from './routes/orders.js';
import adminLoginRouter from './routes/adminLogin.js';
import adminRouter from './routes/admin/index.js';
import { requireAdmin } from './middleware/requireAdmin.js';
import webhooksRouter from './routes/webhooks.js';
import contactRouter from './routes/contact.js';
import newsletterRouter from './routes/newsletter.js';
import debugIpRouter from './routes/debugIp.js';
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);
  // "simple" = Node's plain querystring parser. It does NOT turn
  // ?a[$gt]= into a nested object, which removes a whole class of tricks.
  app.set('query parser', 'simple');

  app.use(helmet());

  // Only my own frontend origin may call the API from a browser.
  app.use(
    cors({
      origin: env.CLIENT_URL,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    })
  );

  // Global limiter. Stricter limiters for login, checkout, contact and
  // newsletter are added in later phases.
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: 'Too many requests' },
    })
  );

  // Payment webhook: raw body, so it is mounted BEFORE express.json().
  app.use('/api/webhooks', withDb, webhooksRouter);

  app.use(express.json({ limit: '10kb' }));
  app.use('/api/contact', withDb, contactRouter);
app.use('/api/newsletter', withDb, newsletterRouter);

  // Health check does not touch the database.
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
if (process.env.DEBUG_IP === '1') app.use('/api/debug/ip', debugIpRouter);
  // Public routes. Each one connects to MongoDB first.
  app.use('/api/categories', withDb, categoriesRouter);
  app.use('/api/products', withDb, productsRouter);
  app.use('/api/cart', withDb, cartRouter);
    app.use('/api/checkout', withDb, checkoutRouter);
  app.use('/api/orders', withDb, ordersRouter);

  // Admin: the login route is the only public one. Everything else is behind requireAdmin.
  app.use('/api/admin/login', withDb, adminLoginRouter);
  app.use('/api/admin', withDb, requireAdmin, adminRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
