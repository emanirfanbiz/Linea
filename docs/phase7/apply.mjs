// Phase 7 patcher. Run once from the repo root:  node docs/phase7/apply.mjs
// It edits the existing files that Phase 7 touches. Safe to run twice: steps that
// are already applied are skipped. Anything it cannot match is listed at the end
// so you can do it by hand. It never prints secret values.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = process.cwd();
const report = { done: [], skipped: [], manual: [] };

if (!fs.existsSync(path.join(root, 'server/src/app.js')) || !fs.existsSync(path.join(root, 'client/src/App.jsx'))) {
  console.error('Run this from the repo root (the folder that contains client and server).');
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

const ENV_BLOCK = `// Checked for length only. The value is never printed anywhere.
const DEMO_PAYMENT_SECRET = process.env.DEMO_PAYMENT_SECRET || '';
if (DEMO_PAYMENT_SECRET.length < 32) {
  problems.push('DEMO_PAYMENT_SECRET must be at least 32 characters (value hidden)');
}

const ORDER_TTL_MINUTES = Number(process.env.ORDER_TTL_MINUTES || 31);
if (!Number.isInteger(ORDER_TTL_MINUTES) || ORDER_TTL_MINUTES < 1 || ORDER_TTL_MINUTES > 120) {
  problems.push('ORDER_TTL_MINUTES must be an integer between 1 and 120');
}

`;

patch('server/src/config/env.js', [
  step('validate DEMO_PAYMENT_SECRET and ORDER_TTL_MINUTES', 'const DEMO_PAYMENT_SECRET', sub('if (problems.length > 0) {', ENV_BLOCK + 'if (problems.length > 0) {')),
  step(
    'export the two new values',
    'MONGODB_URI, DEMO_PAYMENT_SECRET, ORDER_TTL_MINUTES',
    sub(
      'export const env = Object.freeze({ NODE_ENV, PORT, CLIENT_URL, TRUST_PROXY, MONGODB_URI });',
      'export const env = Object.freeze({\n  NODE_ENV, PORT, CLIENT_URL, TRUST_PROXY, MONGODB_URI, DEMO_PAYMENT_SECRET, ORDER_TTL_MINUTES,\n});'
    )
  ),
]);

// ---- server/src/app.js -----------------------------------------------------------

patch('server/src/app.js', [
  step(
    'import the new routers',
    "import checkoutRouter from './routes/checkout.js';",
    sub(
      "import cartRouter from './routes/cart.js';",
      "import cartRouter from './routes/cart.js';\nimport checkoutRouter from './routes/checkout.js';\nimport ordersRouter from './routes/orders.js';\nimport webhooksRouter from './routes/webhooks.js';"
    )
  ),
  step(
    'mount the webhook before express.json()',
    "app.use('/api/webhooks'",
    subRe(
      /[ \t]*\/\/ PHASE 7: the payment webhook route[^\n]*\n[ \t]*\/\/ before express\.json\(\)\.\n/,
      "  // Payment webhook: raw body, so it is mounted BEFORE express.json().\n  app.use('/api/webhooks', withDb, webhooksRouter);\n"
    )
  ),
  step(
    'mount checkout and orders',
    "app.use('/api/checkout'",
    sub(
      "app.use('/api/cart', withDb, cartRouter);",
      "app.use('/api/cart', withDb, cartRouter);\n  app.use('/api/checkout', withDb, checkoutRouter);\n  app.use('/api/orders', withDb, ordersRouter);"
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
        ['indexes', 'node --env-file=.env src/scripts/indexes.js'],
        ['demo:sign', 'node --env-file=.env src/scripts/signEvent.js'],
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
      report.manual.push(`${rel}: could not parse it, add the scripts "indexes" and "demo:sign" by hand`);
    }
  }
}

// ---- client files ---------------------------------------------------------------------

patch('client/src/App.jsx', [
  step(
    'import the new pages',
    "import Checkout from './pages/Checkout.jsx';",
    sub(
      "import NotFound from './pages/NotFound.jsx';",
      "import Checkout from './pages/Checkout.jsx';\nimport CheckoutPay from './pages/CheckoutPay.jsx';\nimport Order from './pages/Order.jsx';\nimport Info from './pages/Info.jsx';\nimport ScrollToHash from './components/motion/ScrollToHash.jsx';\nimport NotFound from './pages/NotFound.jsx';"
    )
  ),
  step(
    'add the new routes',
    'path="/checkout"',
    subRe(
      /^([ \t]*)<Route path="\*"/m,
      '          <Route path="/checkout" element={<Checkout />} />\n          <Route path="/checkout/pay/:token" element={<CheckoutPay />} />\n          <Route path="/order/:token" element={<Order />} />\n          <Route path="/info/:slug" element={<Info />} />\n          <Route path="*"'
    )
  ),
  step(
    'mount ScrollToHash (footer Contact link)',
    '<ScrollToHash />',
    (t) => {
      if (!t.includes('<Routes location={location}>') || !t.includes('</Routes>')) return null;
      return t
        .replace('<Routes location={location}>', () => '<>\n          <ScrollToHash />\n          <Routes location={location}>')
        .replace('</Routes>', () => '</Routes>\n        </>');
    }
  ),
]);

patch('client/src/context/CartProvider.jsx', [
  step(
    'add clear()',
    "type: 'clear'",
    sub(
      "const dismissNotice = useCallback(() => setNotice(''), []);",
      "const dismissNotice = useCallback(() => setNotice(''), []);\n  const clear = useCallback(() => dispatch({ type: 'clear' }), []);"
    )
  ),
  step('expose clear()', /refresh,\s*dismissNotice,\s*clear,/, subRe(/refresh,\s*dismissNotice,\s*\n(\s*)\};/, 'refresh,\n      dismissNotice,\n      clear,\n    };')),
  step(
    'add clear to the memo dependencies',
    'refresh, dismissNotice, clear]',
    sub('refresh, dismissNotice]', 'refresh, dismissNotice, clear]')
  ),
]);

patch('client/src/components/cart/BagDrawer.jsx', [
  step(
    'turn on the Checkout button',
    'to="/checkout"',
    subRe(
      /\{\/\* Phase 7:[\s\S]*?Your bag is saved on this device\.\s*<\/p>/,
      `{empty || status !== 'ready' ? (
            <Button size="lg" className="w-full" disabled>
              Checkout
            </Button>
          ) : (
            <Button as={Link} to="/checkout" size="lg" className="w-full" onClick={closeBag}>
              Checkout
            </Button>
          )}
          <p className="mt-3 text-center text-[13px] text-neutral-600">
            Secure checkout. Your bag is saved on this device.
          </p>`
    )
  ),
]);

patch('client/src/components/ui/Input.jsx', [
  step(
    '16px text on phones (no iPhone zoom)',
    'sm:text-[15px]',
    sub('pt-6 text-[15px] leading-6 text-black', 'pt-6 text-base leading-6 sm:text-[15px] text-black')
  ),
]);

{
  const links = [
    ['Contact us', '/#contact'],
    ['Size guide', '/info/size-guide'],
    ['Shipping & returns', '/info/shipping-returns'],
    ['Our story', '/info/our-story'],
    ['Materials & care', '/info/materials-care'],
    ['Credits', '/info/credits'],
  ];
  patch(
    'client/src/config/nav.js',
    links.map(([label, to]) =>
      step(`footer link "${label}"`, `{ label: '${label}', to:`, sub(`{ label: '${label}' }`, `{ label: '${label}', to: '${to}' }`))
    )
  );
}

// ---- env files and .gitignore ------------------------------------------------------------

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

appendLines('server/.env.example', ['DEMO_PAYMENT_SECRET=', 'ORDER_TTL_MINUTES=31']);
appendLines('.gitignore', ['event.json']);

// server/.env: creates the secret for you. The value is never printed.
{
  const rel = 'server/.env';
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) {
    report.manual.push('server/.env not found: add DEMO_PAYMENT_SECRET (32+ random characters) and ORDER_TTL_MINUTES=31 yourself');
  } else {
    const raw = fs.readFileSync(p, 'utf8');
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    let add = '';
    const secretLine = /^DEMO_PAYMENT_SECRET=(.*)$/m.exec(raw);
    if (!secretLine) add += `DEMO_PAYMENT_SECRET=${crypto.randomBytes(32).toString('hex')}${eol}`;
    else if (secretLine[1].trim().length < 32) report.manual.push('server/.env: DEMO_PAYMENT_SECRET exists but is shorter than 32 characters, replace it');
    if (!/^ORDER_TTL_MINUTES=/m.test(raw)) add += `ORDER_TTL_MINUTES=31${eol}`;
    if (add) {
      fs.writeFileSync(p, (raw.length > 0 && !raw.endsWith('\n') ? raw + eol : raw) + add);
      report.done.push('server/.env: added DEMO_PAYMENT_SECRET (generated, hidden) and ORDER_TTL_MINUTES');
    } else {
      report.skipped.push('server/.env: already has the Phase 7 values');
    }
  }
}

// ---- leftover Stripe wording ----------------------------------------------------------------

const stripeHits = [];
function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(full);
    else if (/\.(jsx?|html)$/.test(entry.name)) {
      fs.readFileSync(full, 'utf8')
        .split(/\r?\n/)
        .forEach((line, i) => {
          if (/stripe/i.test(line)) stripeHits.push(`${path.relative(root, full)}:${i + 1}: ${line.trim().slice(0, 100)}`);
        });
    }
  }
}
scan(path.join(root, 'client/src'));

// ---- report ----------------------------------------------------------------------------------------

const show = (title, list) => {
  if (list.length === 0) return;
  console.log(`\n${title}`);
  for (const item of list) console.log(`  - ${item}`);
};
show('Changed:', report.done);
show('Already done, skipped:', report.skipped);
show('NEEDS YOU (could not patch automatically):', report.manual);
show('Text that still mentions Stripe (change to "Secure checkout"):', stripeHits);
console.log('\nNext: copy the DEMO_PAYMENT_SECRET value from server/.env into the Vercel API project (Settings > Environment Variables),');
console.log('then run `npm run indexes` in the server folder. Do not paste the secret anywhere else.');
