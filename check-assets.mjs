import fs from 'node:fs';
import path from 'node:path';

const root = 'assets';
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'catalog.json'), 'utf8'));

const paths = [];
for (const p of catalog.products) paths.push(...p.images, p.small);
for (const c of catalog.covers) {
  for (const k of ['portrait', 'portrait_small', 'wide', 'wide_small']) if (c[k]) paths.push(c[k]);
}

const missing = paths.filter((p) => !fs.existsSync(path.join(root, p)));
console.log(`${paths.length} files listed, ${missing.length} missing`);
missing.forEach((p) => console.log('MISSING:', p));