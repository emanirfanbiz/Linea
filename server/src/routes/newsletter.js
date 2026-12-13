import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { Subscriber } from '../models/Subscriber.js';
import { validateNewsletterBody } from '../validators/forms.js';
import { verifyTurnstile } from '../services/turnstile.js';

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests' },
});

// POST /api/newsletter
// The answer is the same whether or not the address was already on the list,
// so nobody can use this form to find out who is subscribed.
router.post('/', limiter, async (req, res, next) => {
  try {
    const parsed = validateNewsletterBody(req.body);
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request' });
    const v = parsed.value;

    if (v.website !== '') return res.json({ ok: true }); // honeypot

    if (!(await verifyTurnstile(v.turnstileToken, req.ip))) {
      return res.status(400).json({ error: 'Verification failed' });
    }

    try {
      await Subscriber.updateOne({ email: v.email }, { $setOnInsert: { email: v.email, source: 'footer' } }, { upsert: true });
    } catch (err) {
      if (err?.code !== 11000) throw err; // two requests raced: it is on the list either way
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
