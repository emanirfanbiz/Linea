import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { CATEGORY_SLUGS, MATERIAL_SLUGS, COLORS, BADGES } from '../config/constants.js';

const isWholeNumber = (v) => Number.isInteger(v);

// One row per size. The row's _id is the "variantId" the cart will use in Phase 6.
const sizeSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 12 },
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0,
    validate: { validator: isWholeNumber, message: 'stock must be a whole number' },
  },
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, trim: true, maxlength: 80, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
    category: { type: String, required: true, enum: [...CATEGORY_SLUGS] },
    description: { type: String, default: '', maxlength: 2000 },

    material: { type: String, required: true, enum: [...MATERIAL_SLUGS] },
    stone: { type: String, default: 'none', maxlength: 30 },
    color: { type: String, required: true, enum: [...COLORS] },

    // Money is stored as whole cents. Never as floats.
    priceCents: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: isWholeNumber, message: 'price must be whole cents' },
    },
    compareAtCents: {
      type: Number,
      default: null,
      min: 0,
      validate: { validator: (v) => v == null || Number.isInteger(v), message: 'compare-at must be whole cents' },
    },

    badge: { type: String, enum: [...BADGES], default: null },
    featured: { type: Boolean, default: false },
    rank: { type: Number, default: 100 }, // lower = earlier in "top match" sort

    images: { type: [String], default: [] },
    thumb: { type: String, default: '' },
    sizes: { type: [sizeSchema], default: [] },

    photoCredit: {
      photographer: { type: String, default: '' },
      unsplashId: { type: String, default: '' },
    },

    // Admin "delete" only sets this. Archived products never reach public routes.
    archived: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    // In production, indexes are built by the seed script (syncIndexes), not on
    // every cold start of a serverless function.
    autoIndex: env.NODE_ENV !== 'production',
  }
);

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ archived: 1, category: 1, priceCents: 1 });
productSchema.index({ archived: 1, featured: -1, rank: 1 });

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);