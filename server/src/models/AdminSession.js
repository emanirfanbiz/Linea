import mongoose from 'mongoose';
import { env } from '../config/env.js';

// Only the SHA-256 hash of the session token is stored. The token itself lives
// only in the admin's httpOnly cookie, so a database leak cannot be replayed.
const schema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, autoIndex: env.NODE_ENV !== 'production' }
);

schema.index({ tokenHash: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // MongoDB deletes expired sessions

export const AdminSession = mongoose.models.AdminSession || mongoose.model('AdminSession', schema);
