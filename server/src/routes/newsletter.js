import { Router } from 'express';
import { Subscriber } from '../models/Subscriber.js';
import { validateNewsletterBody } from '../validators/forms.js';
import { verifyTurnstile } from '../services/turnstile.js';
import { dbRateLimit } from '../middleware/dbRateLimit.js';

const router = Router();

// Counted in MongoDB, so the limit holds across serverless instances.
const limiter = dbRateLimit({ name: 'newsletter', windowMs: 15 * 60 * 1000, max: 8 });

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
