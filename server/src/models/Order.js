import mongoose from 'mongoose';
import { env } from '../config/env.js';

const { Schema } = mongoose;

// Snapshot of what was bought, copied from the database at checkout time.
const lineSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, required: true },
  variantId: { type: Schema.Types.ObjectId, required: true },
  slug: { type: String, required: true, maxlength: 80 },
  name: { type: String, required: true, maxlength: 120 },
  image: { type: String, default: '', maxlength: 300 },
  materialLabel: { type: String, default: '', maxlength: 60 },
  sizeLabel: { type: String, default: '', maxlength: 12 },
  priceCents: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1, max: 10 },
  // true = this line's stock is currently held. Flipped atomically, so a line is restocked at most once.
  reserved: { type: Boolean, default: false },
});

const orderSchema = new Schema(
  {
    number: { type: Number, required: true },
    token: { type: String, required: true }, // random, unguessable; the only way to look an order up
    status: { type: String, enum: ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'EXPIRED', 'CANCELLED', 'REFUNDED'], default: 'PENDING' },

    email: { type: String, required: true, maxlength: 120 },
    firstName: { type: String, required: true, maxlength: 50 },
    lastName: { type: String, required: true, maxlength: 50 },
    address1: { type: String, required: true, maxlength: 100 },
    address2: { type: String, default: '', maxlength: 100 },
    city: { type: String, required: true, maxlength: 60 },
    state: { type: String, required: true, maxlength: 2 },
    postalCode: { type: String, required: true, maxlength: 10 },
    country: { type: String, default: 'US', maxlength: 2 },
    phone: { type: String, default: '', maxlength: 20 },

    lines: { type: [lineSchema], default: [] },
    subtotalCents: { type: Number, required: true, min: 0 },
    shippingCents: { type: Number, required: true, min: 0 },
    totalCents: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'usd' },

    paymentRef: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    paidAt: { type: Date, default: null },
    shippedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: true, autoIndex: env.NODE_ENV !== 'production' }
);

orderSchema.index({ token: 1 }, { unique: true });
orderSchema.index({ number: 1 }, { unique: true });
orderSchema.index({ status: 1, expiresAt: 1 });

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
