import fs from 'node:fs';
import path from 'node:path';

// Rebuilds src/data/imageSets.js from the photos in client/public/products.
// Run from the server folder:  npm run images
const root = path.resolve(process.cwd(), '../client/public/products');
if (!fs.existsSync(root)) {
  console.error(`Folder not found: ${root} (run this from the server folder)`);
  process.exit(1);
}

const sets = [];
for (const category of fs.readdirSync(root).sort()) {
  const dir = path.join(root, category);
  if (!fs.statSync(dir).isDirectory() || !/^[a-z0-9-]+$/.test(category)) continue;
  const files = new Set(fs.readdirSync(dir));
  for (const file of [...files].sort()) {
    const m = /^([a-z0-9-]+)-1\.webp$/.exec(file);
    if (!m) continue;
    const slug = m[1];
    const images = [1, 2].map((n) => `${slug}-${n}.webp`).filter((f) => files.has(f));
    const thumb = files.has(`${slug}-1-sm.webp`) ? `${slug}-1-sm.webp` : `${slug}-1.webp`;
    const name = slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
    sets.push({
      set: `${category}/${slug}`,
      category,
      name,
      images: images.map((f) => `/products/${category}/${f}`),
      thumb: `/products/${category}/${thumb}`,
    });
  }
}

const out = [
  '// Photo sets the admin can pick from. Generated from client/public/products by',
  '// `npm run images` (run it again after adding photos). Only these paths can ever be saved.',
  `export const IMAGE_SETS = ${JSON.stringify(sets, null, 2)};`,
  '',
].join('\n');
fs.writeFileSync(path.resolve(process.cwd(), 'src/data/imageSets.js'), out);
console.log(`Wrote ${sets.length} photo sets to src/data/imageSets.js`);
