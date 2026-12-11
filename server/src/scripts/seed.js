// Seeds the products collection from assets/catalog.json (photo notebook output).
//   npm run seed                 first run, refuses to touch a non-empty collection
//   npm run seed -- --reset      wipes ALL products, then seeds again
// Prices and stock below are placeholders from the prototype or invented.
import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';
import { connectDb } from '../db/connect.js';
import { Product } from '../models/Product.js';

const CATALOG_URL = new URL('../../../assets/catalog.json', import.meta.url);

const ringSizes = (stocks) => ['5', '6', '7', '8', '9'].map((label, i) => ({ label, stock: stocks[i] }));
const oneSize = (stock) => [{ label: 'One size', stock }];

// price / compareAt are in dollars here and converted to cents below.
const ROWS = [
  {
    slug: 'halo-cluster-ring', name: 'Halo Cluster Ring', category: 'rings', price: 240,
    material: '14k-gold-vermeil', stone: 'zirconia', color: 'gold', badge: 'trending', featured: true,
    sizes: ringSizes([3, 6, 5, 4, 2]),
    description: 'A sparkling cluster of zirconia set in a delicate halo. Handcrafted in 14k gold vermeil and made to be worn every day.',
  },
  {
    slug: 'bezel-stone-ring', name: 'Bezel Stone Ring', category: 'rings', price: 128,
    material: '18k-gold-vermeil', stone: 'white-topaz', color: 'gold', badge: 'best-seller',
    sizes: ringSizes([4, 5, 6, 3, 1]),
    description: 'A single white topaz in a smooth bezel setting. Quiet, close to the finger and easy to stack.',
  },
  {
    slug: 'open-halo-ring', name: 'Open Halo Ring', category: 'rings', price: 168,
    material: 'sterling-silver-925', stone: 'pave', color: 'silver', badge: 'new-in',
    sizes: ringSizes([2, 4, 5, 3, 0]),
    description: 'An open band finished with a pave halo, cast in sterling silver 925.',
  },
  {
    slug: 'sculpted-wave-ring', name: 'Sculpted Wave Ring', category: 'rings', price: 96, compareAt: 120,
    material: '18k-gold-vermeil', stone: 'none', color: 'gold', badge: 'trending', featured: true,
    sizes: ringSizes([2, 6, 4, 3, 0]),
    description: 'A soft, sculpted wave that wraps the finger in polished gold. Handcrafted in 18k gold vermeil over sterling silver, it is made to be worn every day, stacked or alone.',
  },
  {
    slug: 'floral-pave-band-ring', name: 'Floral Pave Band', category: 'rings', price: 148,
    material: '18k-gold-vermeil', stone: 'zirconia', color: 'rose-gold',
    sizes: ringSizes([1, 1, 1, 0, 0]),
    description: 'A slim band with a small floral cluster of zirconia. Last pieces in stock.',
  },
  {
    slug: 'two-tone-link-bracelet', name: 'Two-Tone Link Bracelet', category: 'bracelets', price: 188,
    material: 'gold-silver-plated', stone: 'none', color: 'gold', badge: 'new-in', featured: true,
    sizes: oneSize(7),
    description: 'Open links in gold and silver tones that sit close and catch the light.',
  },
  {
    slug: 'pave-cuban-bracelet-gold', name: 'Pave Cuban Bracelet', category: 'bracelets', price: 158,
    material: '18k-gold-vermeil', stone: 'pave', color: 'gold', badge: 'best-seller',
    sizes: oneSize(5),
    description: 'A classic cuban chain with a pave finish, in 18k gold vermeil.',
  },
  {
    slug: 'pearl-initial-necklace', name: 'Pearl Initial Necklace', category: 'necklaces', price: 112,
    material: '18k-gold-vermeil', stone: 'pearl', color: 'gold', badge: 'new-in',
    sizes: oneSize(8),
    description: 'A fine chain with a freshwater pearl and a small initial charm.',
  },
  {
    slug: 'heart-initial-chain-necklace', name: 'Heart Initial Chain Necklace', category: 'necklaces', price: 98,
    material: '18k-gold-vermeil', stone: 'none', color: 'gold',
    sizes: oneSize(6),
    description: 'A delicate chain with a tiny heart and initial. Made to be layered or worn alone.',
  },
  {
    slug: 'oval-link-drop-earrings', name: 'Oval Link Drop Earrings', category: 'earrings', price: 118,
    material: '18k-gold-vermeil', stone: 'none', color: 'gold', badge: 'trending',
    sizes: oneSize(9),
    description: 'Oval links that drop lightly from a hook. Handcrafted in 18k gold vermeil.',
  },
  {
    slug: 'gold-huggie-hoops', name: 'Gold Huggie Hoops', category: 'earrings', price: 54, compareAt: 68,
    material: '18k-gold-vermeil', stone: 'none', color: 'gold', badge: 'trending',
    sizes: oneSize(12),
    description: 'Small polished huggie hoops that sit close to the ear. Light enough for every day.',
  },
  {
    slug: 'twisted-hoop-earrings', name: 'Twisted Hoop Earrings', category: 'earrings', price: 72,
    material: 'sterling-silver-925', stone: 'none', color: 'silver',
    sizes: oneSize(7),
    description: 'A twisted rope hoop in sterling silver 925 with a gentle shine.',
  },
];

async function main() {
  const reset = process.argv.includes('--reset');

  const catalog = JSON.parse(readFileSync(CATALOG_URL, 'utf8'));
  const photos = new Map(
        (catalog.products || [])
      .filter((p) => p.role === 'product' || p.role === 'both')
      .map((p) => [p.name, p])
  );

  // Fail loudly BEFORE touching the database if the catalog does not match.
  const problems = [];
  const docs = ROWS.map((row, i) => {
    const photo = photos.get(row.slug);
    if (!photo) {
      problems.push(`no photo entry named "${row.slug}" in catalog.json`);
      return null;
    }
    if (photo.category !== row.category) {
      problems.push(`"${row.slug}" is "${photo.category}" in catalog.json, not "${row.category}"`);
      return null;
    }
    return {
      name: row.name,
      slug: row.slug,
      category: row.category,
      description: row.description,
      material: row.material,
      stone: row.stone,
      color: row.color,
      priceCents: row.price * 100,
      compareAtCents: row.compareAt ? row.compareAt * 100 : null,
      badge: row.badge ?? null,
      featured: Boolean(row.featured),
      rank: i + 1,
      images: photo.images,
      thumb: photo.small,
      sizes: row.sizes,
      photoCredit: { photographer: photo.photographer || '', unsplashId: photo.unsplash_id || '' },
    };
  });

  if (problems.length > 0) {
    console.error('Seed stopped. Nothing was written:');
    for (const p of problems) console.error(` - ${p}`);
    process.exit(1);
  }

  await connectDb();

  const existing = await Product.countDocuments();
  if (existing > 0 && !reset) {
    console.error(`The database already has ${existing} products. Nothing was changed.`);
    console.error('To wipe ALL products and seed again, run: npm run seed -- --reset');
    await mongoose.disconnect();
    process.exit(1);
  }
  if (reset) await Product.deleteMany({});

  await Product.insertMany(docs);
  await Product.syncIndexes();

  const byCategory = {};
  for (const d of docs) byCategory[d.category] = (byCategory[d.category] ?? 0) + 1;
  console.log(`Seeded ${docs.length} products`, byCategory);
  console.log(`On sale: ${docs.filter((d) => d.compareAtCents).length}, featured: ${docs.filter((d) => d.featured).length}`);

  await mongoose.disconnect();
}

main().catch(async (err) => {
  // Name and message only. Never print the connection string.
  console.error(`Seed failed: ${err?.name || 'Error'}: ${err?.message || 'unknown'}`);
  try { await mongoose.disconnect(); } catch { /* ignore */ }
  process.exit(1);
});