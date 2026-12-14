import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { validateLogin } from '../validators/admin.js';
import inboxRouter from './inbox.js';
import {
  checkCredentials,
  clearFailures,
  createSession,
  loginBlocked,
  recordFailure,
  setSessionCookie,
  verifyTurnstile,
} from '../services/adminAuth.js';

// The ONLY public route under /api/admin. It is mounted before requireAdmin in
// app.js; every other method or path falls through to requireAdmin and gets 401.

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests' },
});

router.post('/', limiter, async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    if (!env.ADMIN_ENABLED) return res.status(503).json({ error: 'Admin login is not set up' });

    const parsed = validateLogin(req.body);
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request' });

    const ip = req.ip || 'unknown';
    if (await loginBlocked(ip)) return res.status(429).json({ error: 'Too many attempts' });

    if (!(await verifyTurnstile(parsed.value.turnstileToken, req.ip))) {
      return res.status(400).json({ error: 'Verification failed' });
    }
    
router.use('/inbox', inboxRouter);
    const ok = await checkCredentials(parsed.value.email, parsed.value.password);
    if (!ok) {
      await recordFailure(ip);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    await clearFailures(ip);
    setSessionCookie(res, await createSession());
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
  
});

export default router;
