import crypto from 'node:crypto';
import { RateBucket } from '../models/RateBucket.js';

// A rate limiter whose counters live in MongoDB. The in-memory limiter from
// express-rate-limit counts per serverless instance, so an attacker who is
// spread over several instances gets several times the limit. This one counts
// across all of them. Fixed windows: simple and predictable.
//
// Visitors are identified by a hash of their IP (the raw IP is never stored).
// This relies on TRUST_PROXY being right, see routes/debugIp.js.
export function makeDbRateLimit(Model) {
  return function dbRateLimit({ name, windowMs, max }) {
    return async function limiter(req, res, next) {
      try {
        const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
        const visitor = crypto.createHash('sha256').update(String(req.ip)).digest('hex').slice(0, 24);
        const id = `${name}:${visitor}:${windowStart}`;
        const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowStart + windowMs * 2) } };

        let bucket;
        try {
          bucket = await Model.findOneAndUpdate({ _id: id }, update, { upsert: true, new: true }).lean();
        } catch (err) {
          if (err?.code !== 11000) throw err; // two first requests raced to create it: try once more
          bucket = await Model.findOneAndUpdate({ _id: id }, update, { upsert: true, new: true }).lean();
        }

        res.set('RateLimit-Limit', String(max));
        res.set('RateLimit-Remaining', String(Math.max(0, max - bucket.count)));
        if (bucket.count > max) {
          res.set('Retry-After', String(Math.ceil((windowStart + windowMs - Date.now()) / 1000)));
          return res.status(429).json({ error: 'Too many requests' });
        }
        next();
      } catch (err) {
        next(err);
      }
    };
  };
}

export const dbRateLimit = makeDbRateLimit(RateBucket);
