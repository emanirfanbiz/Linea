import { Router } from 'express';
import { Message } from '../models/Message.js';
import { Subscriber } from '../models/Subscriber.js';
import { validateInboxPatch, validateInboxQuery } from '../validators/forms.js';

// Admin-only lists. This router has NO login check of its own: mount it behind
// your admin guard, for example
//   app.use('/api/admin/inbox', withDb, requireAdmin, inboxRouter);
const router = Router();
const PAGE_SIZE = 20;
const ID_RE = /^[a-f0-9]{24}$/;

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// GET /api/admin/inbox/messages?status=new&page=1
router.get('/messages', async (req, res, next) => {
  try {
    const q = validateInboxQuery(req.query);
    if (!q.ok) return res.status(400).json({ error: 'Invalid request' });
    const filter = q.value.status ? { status: q.value.status } : {};
    const [items, total, unread] = await Promise.all([
      Message.find(filter).sort({ createdAt: -1 }).skip((q.value.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      Message.countDocuments(filter),
      Message.countDocuments({ status: 'new' }),
    ]);
    res.json({
      items: items.map((m) => ({
        id: String(m._id), name: m.name, email: m.email, topic: m.topic,
        message: m.message, status: m.status, createdAt: m.createdAt,
      })),
      total, unread, page: q.value.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/inbox/messages/:id  { status: 'read' | 'new' }
router.patch('/messages/:id', async (req, res, next) => {
  try {
    if (!ID_RE.test(req.params.id)) return res.status(404).json({ error: 'Not found' });
    const body = validateInboxPatch(req.body);
    if (!body.ok) return res.status(400).json({ error: 'Invalid request' });
    const result = await Message.updateOne({ _id: req.params.id }, { $set: { status: body.value.status } });
    if (result.matchedCount !== 1) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/inbox/subscribers?page=1
router.get('/subscribers', async (req, res, next) => {
  try {
    const q = validateInboxQuery(req.query);
    if (!q.ok || q.value.status) return res.status(400).json({ error: 'Invalid request' });
    const [items, total] = await Promise.all([
      Subscriber.find().sort({ createdAt: -1 }).skip((q.value.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      Subscriber.countDocuments(),
    ]);
    res.json({
      items: items.map((s) => ({ id: String(s._id), email: s.email, source: s.source, createdAt: s.createdAt })),
      total, page: q.value.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
