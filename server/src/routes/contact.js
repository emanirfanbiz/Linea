import { Router } from 'express';
import { Message } from '../models/Message.js';
import { validateContactBody } from '../validators/forms.js';
import { verifyTurnstile } from '../services/turnstile.js';
import { dbRateLimit } from '../middleware/dbRateLimit.js';

const router = Router();

// Counted in MongoDB, so the limit holds across serverless instances.
const limiter = dbRateLimit({ name: 'contact', windowMs: 15 * 60 * 1000, max: 5 });

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

// POST /api/contact
router.post('/', limiter, async (req, res, next) => {
  try {
    const parsed = validateContactBody(req.body);
    if (!parsed.ok) return res.status(400).json({ error: 'Invalid request' });
    const v = parsed.value;

    // Honeypot: a real visitor never fills the hidden field. Bots get a fake success.
    if (v.website !== '') return res.json({ ok: true });

    if (!(await verifyTurnstile(v.turnstileToken, req.ip))) {
      return res.status(400).json({ error: 'Verification failed' });
    }

    // Same person sending the same text twice in a row (double click, retry): store it once.
    const since = new Date(Date.now() - DUPLICATE_WINDOW_MS);
    const duplicate = await Message.exists({ email: v.email, message: v.message, createdAt: { $gt: since } });
    if (!duplicate) {
      await Message.create({ name: v.name, email: v.email, topic: v.topic, message: v.message });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
