// Full test purchase against a running site, plus the security checks from the build plan.
//   node scripts/smoke-live.mjs https://your-client.vercel.app
//   node scripts/smoke-live.mjs https://your-client.vercel.app --no-purchase   (read-only checks only)
//
// It uses obviously fake customer data. A purchase leaves ONE paid demo order (and one
// cancelled one) in the database and takes ONE piece out of stock: restore it in /admin.
// Counters are per serverless instance, so wait 15 minutes between runs (checkout is limited).
const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) || '').replace(/\/+$/, '');
const skipPurchase = args.includes('--no-purchase');

if (!/^https?:\/\/[^/\s]+$/.test(base)) {
  console.error('Usage: node scripts/smoke-live.mjs https://your-client.vercel.app [--no-purchase]');
  process.exit(1);
}

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  return ok;
}
function warn(name, detail = '') {
  console.log(`WARN  ${name}${detail ? `  (${detail})` : ''}`);
}

async function call(method, path, { body, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    redirect: 'manual',
    signal: AbortSignal.timeout(25000),
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { status: res.status, json, text, headers: res.headers };
}

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
const ID_RE = /^[a-f0-9]{24}$/;
const FAKE_CUSTOMER = {
  email: 'smoke-test@example.com',
  firstName: 'Smoke',
  lastName: 'Test',
  address1: '1 Test Street',
  address2: '',
  city: 'Austin',
  state: 'TX',
  postalCode: '73301',
  phone: '',
};

async function stockOf(item) {
  const r = await call('POST', '/api/cart/validate', { body: { items: [item] } });
  return r.json?.items?.[0]?.stock ?? null;
}

async function findPurchasable() {
  const list = await call('GET', '/api/products?limit=12');
  for (const p of list.json?.items ?? []) {
    const productId = p.id ?? p._id;
    if (!ID_RE.test(String(productId))) continue;
    let sizes = p.sizes;
    if (!Array.isArray(sizes) || sizes.length === 0) {
      const detail = await call('GET', `/api/products/${encodeURIComponent(p.slug)}`);
      sizes = detail.json?.sizes ?? [];
    }
    for (const s of sizes) {
      const variantId = s.id ?? s._id;
      if (!ID_RE.test(String(variantId))) continue;
      const item = { productId: String(productId), variantId: String(variantId), quantity: 1 };
      const stock = await stockOf(item);
      if (stock !== null && stock >= 3) return { item, stock, name: p.name };
    }
  }
  return null;
}

async function cancelQuietly(token) {
  if (TOKEN_RE.test(String(token))) await call('POST', `/api/checkout/${token}/cancel`);
}

console.log(`\nSmoke test against ${base}\n`);

try {

// ---- 1. the site and the API are up -------------------------------------------
{
  const health = await call('GET', '/api/health');
  check('API health answers through the rewrite', health.status === 200 && health.json?.ok === true, `status ${health.status}`);

  for (const path of ['/', '/shop', '/collections', '/info/size-guide', '/admin/login']) {
    const page = await call('GET', path, { headers: { Accept: 'text/html' } });
    check(`page ${path} loads (SPA fallback)`, page.status === 200 && /<script[^>]+type="module"/.test(page.text), `status ${page.status}`);
  }

  const cats = await call('GET', '/api/categories');
  check('categories endpoint answers', cats.status === 200, `status ${cats.status}`);
  const prods = await call('GET', '/api/products?limit=12');
  check('products endpoint returns items', prods.status === 200 && (prods.json?.items?.length ?? 0) > 0, `status ${prods.status}`);
  const bad = await call('GET', '/api/products?category[$gt]=');
  check('operator injection in a filter is rejected', bad.status === 400, `status ${bad.status}`);
}

// ---- 2. admin is closed -------------------------------------------------------
{
  for (const [method, path] of [
    ['GET', '/api/admin/me'],
    ['GET', '/api/admin/products'],
    ['GET', '/api/admin/orders'],
    ['GET', '/api/admin/stats'],
    ['POST', '/api/admin/products'],
    ['POST', '/api/admin/logout'],
  ]) {
    const r = await call(method, path, method === 'POST' ? { body: {} } : {});
    check(`admin ${method} ${path} without a cookie is 401`, r.status === 401, `status ${r.status}`);
  }
  const login = await call('POST', '/api/admin/login', { body: { email: { $gt: '' }, password: 'x' } });
  if (login.status === 503) warn('admin login is not configured on this server (503)', 'set ADMIN_EMAIL and ADMIN_PASSWORD_HASH');
  else check('admin login rejects an operator object', login.status === 400, `status ${login.status}`);
}

// ---- 3. webhook and CORS ------------------------------------------------------
{
  const noSig = await call('POST', '/api/webhooks/payment', { body: {} });
  check('webhook without a signature is 400', noSig.status === 400, `status ${noSig.status}`);
  const fakeSig = await call('POST', '/api/webhooks/payment', {
    body: {},
    headers: { 'x-linea-signature': `t=${Math.floor(Date.now() / 1000)},v1=${'0'.repeat(64)}` },
  });
  check('webhook with a fake signature is 400', fakeSig.status === 400, `status ${fakeSig.status}`);

  const cors = await call('OPTIONS', '/api/checkout', {
    headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' },
  });
  const allow = cors.headers.get('access-control-allow-origin');
  check('another origin gets no CORS permission', allow !== 'https://evil.example' && allow !== '*', `allow-origin: ${allow ?? 'none'}`);

  const h = await call('GET', '/api/health');
  check('x-powered-by is hidden', !h.headers.get('x-powered-by'));
  if (!h.headers.get('x-content-type-options')) warn('x-content-type-options header missing');
  if (!h.headers.get('strict-transport-security') && base.startsWith('https')) warn('strict-transport-security header missing');
}

// ---- 4. a full test purchase --------------------------------------------------
if (skipPurchase) {
  console.log('\n(--no-purchase: skipping the purchase steps)');
} else {
  const pick = await findPurchasable();
  if (!check('found an in-stock piece with at least 3 left', Boolean(pick))) {
    console.log('\nCannot run the purchase steps. Restock a product in /admin and run again.');
  } else {
    const { item, stock: before } = pick;
    console.log(`      using "${pick.name}", stock before: ${before}`);
    const goodBody = { items: [item], customer: FAKE_CUSTOMER };

    // tampering must be refused, and must never create an order
    const attempts = [
      ['an extra top-level field', { ...goodBody, total: 1 }],
      ['an operator object as the email', { items: [item], customer: { ...FAKE_CUSTOMER, email: { $gt: '' } } }],
      ['an unknown customer field', { items: [item], customer: { ...FAKE_CUSTOMER, role: 'admin' } }],
      ['a client-side price on the item', { items: [{ ...item, priceCents: 1 }], customer: FAKE_CUSTOMER }],
      ['a negative quantity', { items: [{ ...item, quantity: -3 }], customer: FAKE_CUSTOMER }],
    ];
    for (const [label, body] of attempts) {
      const r = await call('POST', '/api/checkout', { body });
      if (r.status === 429) {
        warn('checkout is rate limited, stopping here', 'wait 15 minutes and run again');
        printSummary();
      }
      const refused = r.status === 400;
      if (r.status === 201) await cancelQuietly(r.json?.token);
      check(`checkout refuses ${label}`, refused, `status ${r.status}`);
    }
    check('tampering did not move stock', (await stockOf(item)) === before);

    // the real purchase
    const created = await call('POST', '/api/checkout', { body: goodBody });
    const token = created.json?.token;
    if (!check('checkout creates an order', created.status === 201 && TOKEN_RE.test(String(token)), `status ${created.status}`)) {
      printSummary();
    }

    const priced = await call('POST', '/api/cart/validate', { body: { items: [item] } });
    const subtotal = priced.json?.items?.[0]?.priceCents ?? -1;
    const o1 = await call('GET', `/api/orders/${token}`);
    check('new order is PENDING', o1.json?.status === 'PENDING', `status ${o1.json?.status}`);
    const expectedShipping = subtotal >= (priced.json?.freeShippingThresholdCents ?? 10000) ? 0 : 800;
    check(
      'totals come from the server (price + shipping rule)',
      o1.json?.subtotalCents === subtotal && o1.json?.shippingCents === expectedShipping && o1.json?.totalCents === subtotal + expectedShipping,
      `subtotal ${o1.json?.subtotalCents}, shipping ${o1.json?.shippingCents}, total ${o1.json?.totalCents}`
    );
    check('stock is held while the order is pending', (await stockOf(item)) === before - 1);
    const leaked = ['email', 'address1', 'token', 'paymentRef', 'phone'].filter((k) => k in (o1.json ?? {}));
    check('public order view hides personal data and secrets', leaked.length === 0, leaked.join(', '));
    const byNumber = await call('GET', `/api/orders/${o1.json?.number}`);
    check('an order cannot be looked up by its number', byNumber.status === 404, `status ${byNumber.status}`);

    const paid = await call('POST', `/api/checkout/${token}/demo-pay`);
    check('demo payment marks the order PAID', paid.json?.status === 'PAID', `status ${paid.json?.status}`);
    const o2 = await call('GET', `/api/orders/${token}`);
    check('order lookup shows PAID with a paid time', o2.json?.status === 'PAID' && Boolean(o2.json?.paidAt));
    const again = await call('POST', `/api/checkout/${token}/demo-pay`);
    const o3 = await call('GET', `/api/orders/${token}`);
    check('paying twice changes nothing (idempotent)', again.json?.status === 'PAID' && o3.json?.paidAt === o2.json?.paidAt);
    const cancelPaid = await call('POST', `/api/checkout/${token}/cancel`);
    check('a paid order cannot be cancelled by the customer link', cancelPaid.json?.status === 'PAID', `status ${cancelPaid.json?.status}`);
    check('stock stays down after payment', (await stockOf(item)) === before - 1);

    // abandon path: reserve, then cancel, and the stock comes back exactly once
    const second = await call('POST', '/api/checkout', { body: goodBody });
    const token2 = second.json?.token;
    if (check('a second order can be created', second.status === 201 && TOKEN_RE.test(String(token2)), `status ${second.status}`)) {
      check('second order holds one more piece', (await stockOf(item)) === before - 2);
      const cancelled = await call('POST', `/api/checkout/${token2}/cancel`);
      check('cancelling releases the order', cancelled.json?.status === 'CANCELLED', `status ${cancelled.json?.status}`);
      await call('POST', `/api/checkout/${token2}/cancel`);
      check('stock comes back exactly once', (await stockOf(item)) === before - 1, `expected ${before - 1}`);
    }

    console.log(`\n      Left behind: paid demo order #${o1.json?.number} (stock of "${pick.name}" is now ${before - 1}).`);
    console.log('      Refund it and restore the stock in /admin if you want a clean shop.');
  }
}

} catch (err) {
  const why = err?.cause?.code || err?.name || 'error';
  console.error(`\nThe test stopped: could not complete a request to ${base} (${why}).`);
  console.error('Check the address, that the site is running, and your internet connection.');
  process.exit(1);
}

printSummary();

function printSummary() {
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  if (failed.length) {
    console.log('Failed:');
    for (const f of failed) console.log(`  - ${f.name}`);
  }
  process.exit(failed.length ? 1 : 0);
}
