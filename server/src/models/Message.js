import mongoose from 'mongoose';
import { env } from '../config/env.js';

// A message from the contact form. Stored and shown as plain text only.
const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 60 },
    email: { type: String, required: true, lowercase: true, maxlength: 120 },
    topic: { type: String, required: true, enum: ['order', 'sizing', 'gifting', 'custom', 'other'] },
    message: { type: String, required: true, maxlength: 2000 },
    status: { type: String, enum: ['new', 'read'], default: 'new' },
  },
  { timestamps: true, autoIndex: env.NODE_ENV !== 'production' }
);
messageSchema.index({ createdAt: -1 });
messageSchema.index({ email: 1, createdAt: -1 });

export const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);
