import { env } from '../config/env.js';
import { COOKIE_NAME, findSession, readCookie } from '../services/adminAuth.js';

// Mounted on the WHOLE /api/admin router. Auth is decided here, on the server only.
export async function requireAdmin(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store');

    const session = await findSession(readCookie(req, COOKIE_NAME));
    if (!session) return res.status(401).json({ error: 'Unauthorized' });

    // Extra CSRF guard on top of SameSite=Strict: changes must come from our own
    // admin pages (custom header) and from our own origin.
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const origin = req.get('origin');
      if (req.get('x-requested-with') !== 'linea-admin' || (origin && origin !== env.CLIENT_URL)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }

    next();
  } catch (err) {
    next(err);
  }
}
