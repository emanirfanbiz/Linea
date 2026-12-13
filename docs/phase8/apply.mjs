// Phase 8 patcher (admin). Run once from the repo root:  node docs/phase8/apply.mjs
// Requires Phase 7 to be applied first. It edits the existing files that Phase 8 touches.
// Safe to run twice: steps that are already applied are skipped. Anything it cannot
// match is listed at the end so you can do it by hand. It never prints secret values.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const report = { done: [], skipped: [], manual: [] };

if (!fs.existsSync(path.join(root, 'server/src/app.js')) || !fs.existsSync(path.join(root, 'client/src/App.jsx'))) {
  console.error('Run this from the repo root (the folder that contains client and server).');
  process.exit(1);
}
if (!fs.existsSync(path.join(root, 'server/src/services/orders.js'))) {
  console.error('Phase 7 is not installed (server/src/services/orders.js is missing). Apply the Phase 7 zip first.');
  process.exit(1);
}

// ---- helpers -----------------------------------------------------------------

function read(rel) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) return null;
  const raw = fs.readFileSync(p, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  return { text: raw.replace(/\r\n/g, '\n'), eol };
}

function write(rel, text, eol) {
  fs.writeFileSync(path.join(root, rel), eol === '\r\n' ? text.replace(/\n/g, '\r\n') : text);
}

const step = (name, has, apply) => ({ name, has, apply });
const sub = (find, repl) => (t) => (t.includes(find) ? t.replace(find, () => repl) : null);
const subRe = (re, repl) => (t) => (re.test(t) ? t.replace(re, () => repl) : null);

function patch(rel, steps) {
  const file = read(rel);
  if (!file) {
    report.manual.push(`${rel}: file not found`);
    return;
  }
  let text = file.text;
  let changed = false;
  for (const s of steps) {
    const applied = typeof s.has === 'string' ? text.includes(s.has) : s.has.test(text);
    if (applied) {
      report.skipped.push(`${rel}: ${s.name} (already there)`);
      continue;
    }
    const next = s.apply(text);
    if (next === null || next === text) {
      report.manual.push(`${rel}: ${s.name} (could not find the spot, do it by hand)`);
      continue;
    }
    text = next;
    changed = true;
    report.done.push(`${rel}: ${s.name}`);
  }
  if (changed) write(rel, text, file.eol);
}


// ---- server/src/config/env.js ---------------------------------------------------

const ENV_BLOCK = `// Admin login (Phase 8). Optional: without both values the admin is simply switched off.
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || '';
if (ADMIN_EMAIL && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(ADMIN_EMAIL)) {
  problems.push('ADMIN_EMAIL must be an email address');
}
if (ADMIN_PASSWORD_HASH && !/^scrypt\\.\\d+\\.\\d+\\.\\d+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+$/.test(ADMIN_PASSWORD_HASH)) {
  problems.push('ADMIN_PASSWORD_HASH has the wrong format, create it with npm run admin:hash (value hidden)');
}
const ADMIN_ENABLED = Boolean(ADMIN_EMAIL && ADMIN_PASSWORD_HASH);

const ADMIN_SESSION_HOURS = Number(process.env.ADMIN_SESSION_HOURS || 8);
if (!Number.isInteger(ADMIN_SESSION_HOURS) || ADMIN_SESSION_HOURS < 1 || ADMIN_SESSION_HOURS > 72) {
  problems.push('ADMIN_SESSION_HOURS must be an integer between 1 and 72');
}

// Cloudflare Turnstile secret. Optional: the check is enforced only when it is set.
const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET || '';

`;

patch('server/src/config/env.js', [
  step('validate the admin settings', 'const ADMIN_ENABLED', sub('if (problems.length > 0) {', ENV_BLOCK + 'if (problems.length > 0) {')),
  step(
    'export the admin settings',
    'ADMIN_ENABLED, ADMIN_SESSION_HOURS',
    sub(
      'DEMO_PAYMENT_SECRET, ORDER_TTL_MINUTES,\n});',
      'DEMO_PAYMENT_SECRET, ORDER_TTL_MINUTES,\n  ADMIN_EMAIL, ADMIN_PASSWORD_HASH, ADMIN_ENABLED, ADMIN_SESSION_HOURS, TURNSTILE_SECRET,\n});'
    )
  ),
]);

// ---- server/src/app.js -----------------------------------------------------------

patch('server/src/app.js', [
  step(
    'import the admin routers',
    "import adminRouter from './routes/admin/index.js';",
    sub(
      "import ordersRouter from './routes/orders.js';",
      "import ordersRouter from './routes/orders.js';\nimport adminLoginRouter from './routes/adminLogin.js';\nimport adminRouter from './routes/admin/index.js';\nimport { requireAdmin } from './middleware/requireAdmin.js';"
    )
  ),
  step(
    'mount the admin routes (login first, everything else behind requireAdmin)',
    'requireAdmin, adminRouter',
    sub(
      "app.use('/api/orders', withDb, ordersRouter);",
      "app.use('/api/orders', withDb, ordersRouter);\n\n  // Admin: the login route is the only public one. Everything else is behind requireAdmin.\n  app.use('/api/admin/login', withDb, adminLoginRouter);\n  app.use('/api/admin', withDb, requireAdmin, adminRouter);"
    )
  ),
]);

// ---- server/package.json -----------------------------------------------------------

{
  const rel = 'server/package.json';
  const file = read(rel);
  if (!file) report.manual.push(`${rel}: file not found`);
  else {
    try {
      const pkg = JSON.parse(file.text);
      pkg.scripts ??= {};
      let changed = false;
      for (const [k, v] of [
        ['admin:hash', 'node --env-file=.env src/scripts/adminHash.js'],
        ['images', 'node src/scripts/imageSets.js'],
      ]) {
        if (pkg.scripts[k]) report.skipped.push(`${rel}: script ${k} (already there)`);
        else {
          pkg.scripts[k] = v;
          changed = true;
          report.done.push(`${rel}: added script ${k}`);
        }
      }
      if (changed) write(rel, JSON.stringify(pkg, null, 2) + '\n', file.eol);
    } catch {
      report.manual.push(`${rel}: could not parse it, add the scripts "admin:hash" and "images" by hand`);
    }
  }
}

// ---- Order model: fulfilment statuses ------------------------------------------------

patch('server/src/models/Order.js', [
  step(
    'add SHIPPED, DELIVERED and REFUNDED statuses',
    "'DELIVERED'",
    sub(
      "enum: ['PENDING', 'PAID', 'EXPIRED', 'CANCELLED']",
      "enum: ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'EXPIRED', 'CANCELLED', 'REFUNDED']"
    )
  ),
  step(
    'add shippedAt and deliveredAt',
    'shippedAt:',
    sub(
      'paidAt: { type: Date, default: null },',
      'paidAt: { type: Date, default: null },\n    shippedAt: { type: Date, default: null },\n    deliveredAt: { type: Date, default: null },'
    )
  ),
]);

// ---- client: customers must still see their order after it ships ----------------------

patch('client/src/pages/Order.jsx', [
  step(
    'treat SHIPPED and DELIVERED as paid',
    "['PAID', 'SHIPPED', 'DELIVERED']",
    sub("const paid = order?.status === 'PAID';", "const paid = ['PAID', 'SHIPPED', 'DELIVERED'].includes(order?.status);")
  ),
]);

patch('client/src/pages/CheckoutPay.jsx', [
  step(
    'redirect shipped orders to the confirmation page',
    "['PAID', 'SHIPPED', 'DELIVERED'].includes(data.status)",
    sub("if (data.status === 'PAID')", "if (['PAID', 'SHIPPED', 'DELIVERED'].includes(data.status))")
  ),
]);

// ---- no page curtain for /admin --------------------------------------------------------

patch('client/src/components/motion/PageTransition.jsx', [
  step(
    'skip the curtain on admin pages',
    "startsWith('/admin')",
    sub(
      '    const transition = { duration: reduce ? 0.2 : STEP, ease: EASE };',
      "    // Admin pages: plain navigation, no curtain.\n    if (location.pathname.startsWith('/admin') || shown.pathname.startsWith('/admin')) {\n      if (location !== shown) setShown(location);\n      return undefined;\n    }\n\n    const transition = { duration: reduce ? 0.2 : STEP, ease: EASE };"
    )
  ),
]);

// ---- App.jsx ------------------------------------------------------------------------------

patch('client/src/App.jsx', [
  step(
    'import AdminApp',
    "import AdminApp from './pages/admin/AdminApp.jsx';",
    sub("import NotFound from './pages/NotFound.jsx';", "import AdminApp from './pages/admin/AdminApp.jsx';\nimport NotFound from './pages/NotFound.jsx';")
  ),
  step(
    'add the /admin route',
    'path="/admin/*"',
    subRe(/^([ \t]*)<Route path="\*"/m, '          <Route path="/admin/*" element={<AdminApp />} />\n          <Route path="*"')
  ),
]);

// ---- env examples --------------------------------------------------------------------------

function appendLines(rel, lines) {
  const file = read(rel);
  if (!file) {
    report.manual.push(`${rel}: file not found`);
    return;
  }
  let text = file.text;
  const missing = lines.filter((l) => !new RegExp(`^${l.split('=')[0]}=?`, 'm').test(text));
  if (missing.length === 0) {
    report.skipped.push(`${rel}: nothing to add`);
    return;
  }
  if (text.length > 0 && !text.endsWith('\n')) text += '\n';
  write(rel, text + missing.join('\n') + '\n', file.eol);
  report.done.push(`${rel}: added ${missing.map((l) => l.split('=')[0]).join(', ')}`);
}

appendLines('server/.env.example', ['ADMIN_EMAIL=', 'ADMIN_PASSWORD_HASH=', 'ADMIN_SESSION_HOURS=8', 'TURNSTILE_SECRET=']);
appendLines('client/.env.example', ['VITE_TURNSTILE_SITE_KEY=']);

// ---- report ----------------------------------------------------------------------------------

const show = (title, list) => {
  if (list.length === 0) return;
  console.log(`\n${title}`);
  for (const item of list) console.log(`  - ${item}`);
};
show('Changed:', report.done);
show('Already done, skipped:', report.skipped);
show('NEEDS YOU (could not patch automatically):', report.manual);
console.log('\nNext (from the server folder):');
console.log('  1. npm run admin:hash -- you@example.com     (asks for a password, writes server/.env)');
console.log('  2. npm run indexes');
console.log('  3. npm run dev');
console.log('Then copy ADMIN_EMAIL and ADMIN_PASSWORD_HASH from server/.env into the Vercel API project before you deploy.');
