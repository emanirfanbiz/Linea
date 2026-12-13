## Phase 7: Checkout and orders with a DEMO payment provider (built, not verified)
- Owner decision: no real payments (Stripe unavailable in Pakistan). US store, USD, United States only, no emails, no newsletter checkbox.
- Server: models Order + Counter (order numbers from #1001), services/orders.js (atomic stock, lifecycle, payment events), validators/checkout.js,
  routes checkout/orders/webhooks, payments/{index,demoProvider}.js (HMAC-SHA256 signed events, 5 minute tolerance), scripts indexes.js and signEvent.js.
- Flow: POST /api/checkout creates a PENDING order, then reserves stock line by line (one conditional $inc each, price must still match) with undo.
  /checkout/pay/:token shows the demo payment page (no card fields); POST /api/checkout/:token/demo-pay makes the SERVER sign and apply the event
  (the browser cannot forge it). /order/:token polls up to 10 s and clears the bag when PAID. Lookups use the random token only, never the order number.
- Expiry: ORDER_TTL_MINUTES (default 31). No timers: expired orders are released lazily on each checkout and order lookup, so held stock can
  show as unavailable until the next checkout or lookup. A daily Vercel cron could sweep too (optional).
- New env vars (API project): DEMO_PAYMENT_SECRET (>= 32 chars), ORDER_TTL_MINUTES. Run `npm run indexes` once per database.
- When a real gateway exists: replace payments/demoProvider.js and delete the demo-pay route.
- Webhook route (/api/webhooks/payment) is mounted before express.json() in app.js. Signature header: x-linea-signature (t=<unix>,v1=<hmac>).
- Footer links work: /info/:slug pages (placeholder copy in pages/Info.jsx) and /#contact scrolls via components/motion/ScrollToHash.jsx.
  Stripe wording replaced with "Secure checkout".
- Applied with docs/phase7/apply.mjs (patches existing files, idempotent). Bag drawer Checkout button now links to /checkout.
- Not verified: everything above in a browser, the test checklist (last-item race, price tampering, webhook signature and replay, expiry,
  NoSQL injection), Atlas indexes in production. Needs the adversarial review from the build plan.
