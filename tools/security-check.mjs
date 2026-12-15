#!/usr/bin/env node
// LINEA security check: attack-style tests against a running API (and optionally the deployed site).
// No packages needed, Node 20+.   Run from the repo root:
//
//   node tools/security-check.mjs                                  local API on port 5000, read-only tests
//   node tools/security-check.mjs --base=https://YOUR-SITE.vercel.app --site=https://YOUR-SITE.vercel.app
//
// Flags:
//   --base=URL            where the API answers (default http://localhost:5000). A deployed site works too
//                         (requests go through the Vercel rewrite).
//   --site=URL            also check the deployed pages' security headers
//   --with-orders         ALSO create one real test order and cancel it (writes to the database)
//   --ratelimit           ALSO check that the contact form rate limit trips (uses up your own quota for 15 min)
//   --bruteforce          ALSO fire bad admin logins. WARNING: this can lock the admin out for ~15 minutes
//   --webhook-path=PATH   path of the payment webhook (for example /api/webhooks/demo) to test unsigned events
//   --admin-login=PATH    admin login path (default /api/admin/login)
//
// It never prints secrets. Exit code 1 if any test FAILs.

import { readFileSync, existsSync } from 'node:fs';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...rest] = a.replace(/^--/, '').split('=');
    return [k, rest.length ? rest.join('=') : true];
  })
);
const API = String(args.base || 'http://localhost:5000').replace(/\/$/, '');
const SITE = args.site ? String(args.site).replace(/\/$/, '') : null;
const LOGIN_PATH = String(args['admin-login'] || '/api/admin/login');

async function call(path, { method = 'GET', headers = {}, body, base = API } = {}) {
  const init = { method, headers: { ...headers }, redirect: 'manual', signal: AbortSignal.timeout(20000) };
  if (body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    if (!init.headers['Content-Type']) init.headers['Content-Type'] = 'application/json';
  }
  try {
    const res = await fetch(base + path, init);
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, headers: res.headers, text, json };
  } catch (err) {
    return { status: 0, headers: new Headers(), text: '', json: null, error: err.message };
  }
}

const results = [];
let section = '';
const heading = (name) => { section = name; console.log(`\n== ${name}`); };
async function check(name, fn) {
  let outcome;
  try { outcome = await fn(); } catch (err) { outcome = `crashed: ${err.message}`; }
  let kind = 'PASS', note = '';
  if (outcome === true || outcome === undefined) kind = 'PASS';
  else if (outcome && outcome.skip) { kind = 'SKIP'; note = outcome.skip; }
  else if (outcome && outcome.warn) { kind = 'WARN'; note = outcome.warn; }
  else { kind = 'FAIL'; note = String(outcome); }
  results.push({ section, name, kind, note });
  console.log(`${kind.padEnd(4)}  ${name}${note ? `   (${note})` : ''}`);
}
const expect = (res, codes, extra = '') => {
  const list = Array.isArray(codes) ? codes : [codes];
  return list.includes(res.status) ? true : `got ${res.status}${res.error ? ' ' + res.error : ''}, wanted ${list.join(' or ')}${extra}`;
};
const hasStackLeak = (text) => /node_modules|\bat\s+\S+\s+\(|\.js:\d+:\d+|MongoServerError|MongooseError|ValidationError/.test(text);

// ---------------------------------------------------------------- reachability
heading('Reachability');
const alive = await call('/api/health');
await check(`API answers at ${API}`, () => expect(alive, 200));
if (alive.status !== 200) {
  console.log('\nThe API is not reachable, so the other tests cannot run. Start it (npm run dev in server) or check --base.');
  process.exit(1);
}

// ---------------------------------------------------------------- headers and CORS
heading('Headers and CORS');
await check('no X-Powered-By header', () => (alive.headers.get('x-powered-by') ? 'header is present' : true));
await check('X-Content-Type-Options: nosniff', () => (alive.headers.get('x-content-type-options') === 'nosniff' ? true : 'missing'));
await check('a foreign origin gets no CORS permission', async () => {
  const res = await call('/api/health', { headers: { Origin: 'https://evil.example' } });
  const allowed = res.headers.get('access-control-allow-origin');
  return !allowed || allowed === 'null' || !allowed.includes('evil.example') ? (allowed === '*' ? 'allows every origin (*)' : true) : `echoes ${allowed}`;
});
await check('malformed JSON gives a generic error, no stack trace', async () => {
  const res = await call('/api/cart/validate', { method: 'POST', body: '{bad json' });
  if (res.status >= 500) return `got ${res.status}`;
  return hasStackLeak(res.text) ? 'response leaks internals' : true;
});
await check('unknown API path gives a generic 404', async () => {
  const res = await call('/api/does-not-exist-xyz');
  return res.status === 404 && !hasStackLeak(res.text) ? true : `got ${res.status}`;
});
await check('temporary /api/debug/ip route is switched off', async () => expect(await call('/api/debug/ip'), 404, ' (set DEBUG_IP back to unset)'));

// ---------------------------------------------------------------- injection
heading('Injection and input validation');
const enc = encodeURIComponent;
for (const [label, path] of [
  ['category[$gt]=', '/api/products?category[$gt]='],
  ['category[$ne]=null', '/api/products?category[$ne]=null'],
  ['$where=1', '/api/products?$where=1'],
  ['repeated category param', '/api/products?category=rings&category=earrings'],
  ['regex search q=.*', '/api/products?q=.*'],
  ['unknown filter', '/api/products?foo=bar'],
  ['negative limit', '/api/products?limit=-1'],
  ['product slug {"$gt":""}', `/api/products/${enc('{"$gt":""}')}`],
  ['order lookup with an operator-looking token', `/api/orders/${enc('{"$ne":null}')}`],
]) {
  await check(`rejected: ${label}`, async () => {
    const res = await call(path);
    return res.status === 400 || res.status === 404 ? (hasStackLeak(res.text) ? 'leaks internals' : true) : `got ${res.status}`;
  });
}

const A = 'a'.repeat(24);
const B = 'b'.repeat(24);
const cartLine = { productId: A, variantId: B, quantity: 1 };
for (const [label, body] of [
  ['operator object as productId', { items: [{ ...cartLine, productId: { $ne: null } }] }],
  ['price sent by the browser', { items: [{ ...cartLine, priceCents: 1 }] }],
  ['quantity 0', { items: [{ ...cartLine, quantity: 0 }] }],
  ['negative quantity', { items: [{ ...cartLine, quantity: -5 }] }],
  ['quantity 11', { items: [{ ...cartLine, quantity: 11 }] }],
  ['fractional quantity', { items: [{ ...cartLine, quantity: 1.5 }] }],
  ['quantity as a string', { items: [{ ...cartLine, quantity: '1' }] }],
  ['extra top-level field', { items: [cartLine], total: 1 }],
  ['items as an object', { items: { $gt: '' } }],
]) {
  await check(`cart rejects: ${label}`, async () => expect(await call('/api/cart/validate', { method: 'POST', body }), 400));
}

await check('contact rejects a script tag in the name field', async () =>
  expect(await call('/api/contact', { method: 'POST', body: { name: '<script>alert(1)</script>', email: 't@example.com', topic: 'order', message: 'A long enough message', website: '' } }), 400));
await check('contact rejects an operator object as email', async () =>
  expect(await call('/api/contact', { method: 'POST', body: { name: 'Test Person', email: { $gt: '' }, topic: 'order', message: 'A long enough message', website: '' } }), 400));
await check('newsletter rejects an operator object as email', async () =>
  expect(await call('/api/newsletter', { method: 'POST', body: { email: { $gt: '' }, website: '' } }), 400));
await check('admin login rejects operator objects (never 200, never 5xx)', async () => {
  const res = await call(LOGIN_PATH, { method: 'POST', body: { email: { $gt: '' }, password: { $gt: '' } } });
  if (res.status === 404) return { skip: `no route at ${LOGIN_PATH}, pass --admin-login=...` };
  return [400, 401, 429].includes(res.status) ? true : `got ${res.status}`;
});

// ---------------------------------------------------------------- authorization
heading('Admin authorization (no cookie)');
const adminReads = ['/api/admin/me', '/api/admin/stats', '/api/admin/products', '/api/admin/orders', '/api/admin/inbox/messages', '/api/admin/inbox/subscribers'];
for (const path of adminReads) {
  await check(`401 without a cookie: GET ${path}`, async () => {
    const res = await call(path);
    return res.status === 401 ? true : res.status === 404 ? { warn: '404: route may not exist in your admin, fine if so' } : `got ${res.status}`;
  });
}
await check('401 even for an admin path that does not exist (guard covers the whole router)', async () =>
  expect(await call('/api/admin/definitely-not-a-route-xyz'), 401, ', so the guard is not router-wide'));
for (const [method, path] of [
  ['POST', '/api/admin/products'],
  ['PUT', '/api/admin/products/000000000000000000000000'],
  ['PATCH', '/api/admin/orders/000000000000000000000000'],
  ['DELETE', '/api/admin/products/000000000000000000000000'],
]) {
  await check(`401 without a cookie: ${method} ${path}`, async () => expect(await call(path, { method, body: {} }), 401));
}
await check('a made-up session cookie is refused', async () => {
  const fake = 'A'.repeat(43);
  const res = await call('/api/admin/me', { headers: { Cookie: `linea_admin=${fake}; __Host-linea_admin=${fake}; session=${fake}; token=${fake}` } });
  return expect(res, 401);
});

// ---------------------------------------------------------------- webhook
heading('Payment webhook');
await check('an unsigned payment event is rejected', async () => {
  if (!args['webhook-path']) return { skip: 'pass --webhook-path=/api/webhooks/... to test this' };
  const res = await call(String(args['webhook-path']), { method: 'POST', body: { id: 'evt_fake', type: 'payment.succeeded', sessionId: 'fake' } });
  return res.status >= 400 && res.status < 500 ? true : `got ${res.status}, an unsigned event must be refused`;
});
await check('an event with a forged signature is rejected', async () => {
  if (!args['webhook-path']) return { skip: 'pass --webhook-path=/api/webhooks/... to test this' };
  const forged = { 'x-signature': 'deadbeef', 'x-linea-signature': 't=1,v1=' + '0'.repeat(64), 'stripe-signature': 't=1,v1=' + '0'.repeat(64) };
  const res = await call(String(args['webhook-path']), { method: 'POST', headers: forged, body: { id: 'evt_fake', type: 'payment.succeeded', sessionId: 'fake' } });
  return res.status >= 400 && res.status < 500 ? true : `got ${res.status}`;
});

// ---------------------------------------------------------------- checkout tampering (read-only: all of these must fail)
heading('Checkout tampering');
const catalog = await call('/api/products?limit=48');
const products = Array.isArray(catalog.json?.items) ? catalog.json.items : [];
let pick = null;
for (const p of products) {
  const size = (p.sizes || []).find((s) => s.stock >= 3);
  if (size) { pick = { product: p, size }; break; }
}
const customer = { email: 'security-check@example.com', firstName: 'Sec', lastName: 'Check', address1: '1 Test Street', address2: '', city: 'Austin', state: 'TX', postalCode: '78701', phone: '' };
const goodItem = pick ? { productId: pick.product.id, variantId: pick.size.id, quantity: 1 } : null;
if (!pick) {
  await check('checkout tampering tests', () => ({ skip: 'no product with at least 3 in stock found' }));
} else {
  for (const [label, body] of [
    ['price in the item', { items: [{ ...goodItem, priceCents: 1 }], customer }],
    ['price at the top level', { items: [goodItem], customer, totalCents: 1 }],
    ['total inside customer', { items: [goodItem], customer: { ...customer, totalCents: 1 } }],
    ['country sent by the browser', { items: [goodItem], customer: { ...customer, country: 'PK' } }],
    ['quantity 0', { items: [{ ...goodItem, quantity: 0 }], customer }],
    ['negative quantity', { items: [{ ...goodItem, quantity: -2 }], customer }],
    ['quantity 11', { items: [{ ...goodItem, quantity: 11 }], customer }],
    ['operator object as email', { items: [goodItem], customer: { ...customer, email: { $gt: '' } } }],
    ['script tag in the address', { items: [goodItem], customer: { ...customer, address1: '<script>alert(1)</script>' } }],
    ['empty bag', { items: [], customer }],
  ]) {
    await check(`checkout rejects: ${label}`, async () => expect(await call('/api/checkout', { method: 'POST', body }), 400));
  }
}

// ---------------------------------------------------------------- real order (writes data)
heading('Real order and stock (--with-orders)');
if (!args['with-orders']) {
  await check('create, verify and cancel a test order', () => ({ skip: 'add --with-orders to run (writes one cancelled order)' }));
} else if (!pick) {
  await check('create, verify and cancel a test order', () => ({ skip: 'no product with at least 3 in stock' }));
} else {
  const stockOf = async () => {
    const res = await call(`/api/products/${pick.product.slug}`);
    return res.json?.item?.sizes?.find((s) => s.id === pick.size.id)?.stock;
  };
  const before = await stockOf();
  let token = null;
  let number = null;
  await check('a valid order is created', async () => {
    const res = await call('/api/checkout', { method: 'POST', body: { items: [goodItem], customer } });
    if (res.status !== 201) return `got ${res.status}`;
    token = res.json?.token; number = res.json?.number;
    return typeof token === 'string' && token.length >= 32 ? true : 'no usable token returned';
  });
  if (token) {
    await check('stock went down by 1 while the order is held', async () => {
      const now = await stockOf();
      return now === before - 1 ? true : `was ${before}, now ${now}`;
    });
    await check('the order total comes from the database price, not the browser', async () => {
      const res = await call(`/api/orders/${token}`);
      const o = res.json?.order ?? res.json;
      const total = o?.totalCents ?? o?.total;
      if (!Number.isFinite(total)) return { skip: 'could not find totalCents in the order response' };
      const subtotal = pick.product.priceCents;
      const expected = subtotal + (subtotal >= 10000 ? 0 : 800);
      return total === expected ? true : `order total ${total}, expected ${expected}`;
    });
    await check('an order cannot be opened by its (guessable) number', async () => expect(await call(`/api/orders/${number}`), [400, 404]));
    await check('cancelling gives the stock back', async () => {
      const res = await call(`/api/checkout/${token}/cancel`, { method: 'POST' });
      if (res.status !== 200) return `cancel got ${res.status}`;
      const now = await stockOf();
      return now === before ? true : `was ${before}, now ${now}`;
    });
    await check('cancelling twice does not restock twice', async () => {
      await call(`/api/checkout/${token}/cancel`, { method: 'POST' });
      const now = await stockOf();
      return now === before ? true : `was ${before}, now ${now}`;
    });
  }
}

// ---------------------------------------------------------------- rate limits
heading('Rate limits (--ratelimit, --bruteforce)');
if (!args.ratelimit) {
  await check('contact form rate limit trips', () => ({ skip: 'add --ratelimit to run (blocks your own contact form for ~15 min)' }));
} else {
  await check('contact form rate limit trips within 10 requests', async () => {
    const codes = [];
    for (let i = 0; i < 10; i++) {
      // The honeypot field is filled, so nothing is stored, but the request still counts.
      const res = await call('/api/contact', { method: 'POST', body: { name: 'Rate Test', email: 'rate@example.com', topic: 'other', message: `Rate limit probe number ${i}`, website: 'probe' } });
      codes.push(res.status);
    }
    return codes.includes(429) ? true : `no 429 seen: ${codes.join(' ')}`;
  });
}
if (!args.bruteforce) {
  await check('repeated bad admin logins get limited', () => ({ skip: 'add --bruteforce to run (can lock the admin out for ~15 min)' }));
} else {
  await check('repeated bad admin logins get limited', async () => {
    const codes = [];
    for (let i = 0; i < 12; i++) {
      const res = await call(LOGIN_PATH, { method: 'POST', body: { email: 'nobody@example.com', password: `wrong-password-${i}` } });
      codes.push(res.status);
    }
    if (codes.every((c) => c === 404)) return { skip: `no route at ${LOGIN_PATH}` };
    return codes.includes(429) ? true : `no 429 seen: ${codes.join(' ')}`;
  });
}

// ---------------------------------------------------------------- deployed site
heading('Deployed site headers (--site)');
if (!SITE) {
  await check('page headers', () => ({ skip: 'pass --site=https://your-site.vercel.app to run' }));
} else {
  const page = await call('/', { base: SITE });
  await check('home page loads', () => expect(page, 200));
  await check('Content-Security-Policy is enforced', () => {
    if (page.headers.get('content-security-policy')) return true;
    if (page.headers.get('content-security-policy-report-only')) return { warn: 'only Report-Only so far, switch it to enforcing' };
    return 'no CSP header';
  });
  await check('X-Content-Type-Options: nosniff', () => (page.headers.get('x-content-type-options') === 'nosniff' ? true : 'missing'));
  await check('clickjacking protection (X-Frame-Options or frame-ancestors)', () => {
    const xfo = page.headers.get('x-frame-options');
    const csp = `${page.headers.get('content-security-policy') || ''} ${page.headers.get('content-security-policy-report-only') || ''}`;
    return xfo || /frame-ancestors/.test(csp) ? true : 'neither is set';
  });
  await check('Referrer-Policy is set', () => (page.headers.get('referrer-policy') ? true : 'missing'));
  await check('Permissions-Policy is set', () => (page.headers.get('permissions-policy') ? true : 'missing'));
  await check('HTTPS is enforced (Strict-Transport-Security)', () => {
    if (!SITE.startsWith('https://')) return { skip: 'not an https site' };
    return page.headers.get('strict-transport-security') ? true : { warn: 'header missing' };
  });
  await check('no inline <script> blocks in the page (CSP friendly)', () => {
    const inline = [...page.text.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].filter((m) => m[1].trim() && !/type=["']application\/(ld\+)?json/.test(m[0]));
    return inline.length === 0 ? true : { warn: `${inline.length} inline script(s) found, a strict CSP would block them` };
  });
  await check('robots.txt keeps crawlers out of /admin', async () => {
    const res = await call('/robots.txt', { base: SITE });
    return res.status === 200 && /Disallow:\s*\/admin/.test(res.text) ? true : `got ${res.status}`;
  });
  await check('the API answers through the site (rewrite works)', async () => expect(await call('/api/health', { base: SITE }), 200));
}

// ---------------------------------------------------------------- static checks
heading('Repository (run from the repo root)');
for (const file of ['client/package.json', 'server/package.json']) {
  await check(`${file}: every dependency is pinned to an exact version`, () => {
    if (!existsSync(file)) return { skip: `${file} not found (run from the repo root)` };
    const pkg = JSON.parse(readFileSync(file, 'utf8'));
    const loose = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([, v]) => !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(v));
    return loose.length === 0 ? true : `not exact: ${loose.map(([k, v]) => `${k}@${v}`).join(', ')}`;
  });
}

// ---------------------------------------------------------------- summary
const count = (k) => results.filter((r) => r.kind === k).length;
console.log(`\n${count('PASS')} passed, ${count('FAIL')} failed, ${count('WARN')} warnings, ${count('SKIP')} skipped`);
if (count('FAIL') > 0) {
  console.log('\nFailed:');
  for (const r of results.filter((x) => x.kind === 'FAIL')) console.log(`  - [${r.section}] ${r.name}: ${r.note}`);
}
process.exit(count('FAIL') > 0 ? 1 : 0);
