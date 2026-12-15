import mongoose from 'mongoose';

// Request counters for the database-backed rate limiter. One document per
// (route, visitor, time window). MongoDB removes old ones by itself (TTL index).
const bucketSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});
bucketSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateBucket = mongoose.models.RateBucket || mongoose.model('RateBucket', bucketSchema);
