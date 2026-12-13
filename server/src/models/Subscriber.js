import mongoose from 'mongoose';

// Newsletter list. The unique index on email must exist, so (unlike the other
// models) indexes are always built automatically; the collection stays tiny.
const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, maxlength: 120 },
    source: { type: String, default: 'footer', maxlength: 20 },
  },
  { timestamps: true }
);
subscriberSchema.index({ email: 1 }, { unique: true });

export const Subscriber = mongoose.models.Subscriber || mongoose.model('Subscriber', subscriberSchema);
