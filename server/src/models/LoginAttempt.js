import mongoose from 'mongoose';
import { env } from '../config/env.js';

// Failed-login counters kept in the database, so they are shared by every
// serverless instance (the in-memory rate limiter is not).
const schema = new mongoose.Schema(
  {
    key: { type: String, required: true }, // "ip:<sha256 of ip>" or "all"
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { autoIndex: env.NODE_ENV !== 'production' }
);

schema.index({ key: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const LoginAttempt = mongoose.models.LoginAttempt || mongoose.model('LoginAttempt', schema);
