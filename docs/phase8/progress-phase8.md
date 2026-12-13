## Phase 8: Admin (built, not verified in a browser)
- Login: ONE admin account in env vars (ADMIN_EMAIL, ADMIN_PASSWORD_HASH). Hash is Node's built-in scrypt (format scrypt.N.r.p.salt.hash), created with
  `npm run admin:hash -- you@example.com` (hidden prompt, writes server/.env). No new packages. Admin is switched off (login returns 503) if either value is missing.
- Sessions: random 256-bit token in an httpOnly, SameSite=Strict cookie (`linea_admin`, Path=/api/admin, Secure in production, 8 h by default via ADMIN_SESSION_HOURS).
  Only the SHA-256 of the token is stored (collection AdminSession, TTL index), so logout (POST /api/admin/logout) really revokes it.
- requireAdmin guards the WHOLE /api/admin router (mounted in app.js). Only POST /api/admin/login is public (mounted before it). Changes (non-GET) also need the
  header `X-Requested-With: linea-admin` and a matching Origin (CSRF guard on top of SameSite).
- Brute force: in-memory limiter (20 per 15 min per instance) PLUS a MongoDB-backed lockout (8 failures per IP and 40 overall per 15 min, collection LoginAttempt),
  which is shared by all serverless instances. Credentials are checked in constant time and one scrypt run always happens, even for a wrong email.
  req.ip depends on TRUST_PROXY (still unverified, see Phase 1 notes): re-check in Phase 10.
- Turnstile: enforced only if TURNSTILE_SECRET is set on the API; the widget shows only if VITE_TURNSTILE_SITE_KEY is set on the client. Set both or neither.
- API: GET /me, POST /logout, GET /meta, GET /stats, products (GET list with q/status/page, GET :id, POST, PUT :id, POST :id/archive, POST :id/restore),
  orders (GET list, GET :id, POST :id/status). No delete route exists: products are archived, orders are never deleted.
- Product images: only photo sets listed in server/src/data/imageSets.js can be saved (22 sets). Regenerate with `npm run images` after adding photos.
  The browser sends a set name, the server builds the paths.
- Sizes: existing sizes keep their _id (the cart variantId). Stock in the editor is an exact number that REPLACES the count, so it can overwrite a reservation that
  happened a moment earlier (rare; documented limitation).
- Order statuses now: PENDING, PAID, SHIPPED, DELIVERED, EXPIRED, CANCELLED, REFUNDED. Allowed changes: PENDING>CANCELLED (releases stock),
  PAID>SHIPPED|REFUNDED, SHIPPED>DELIVERED|REFUNDED, DELIVERED>REFUNDED. Refund is a status only (no money, no automatic restock).
  Order model got shippedAt and deliveredAt. The customer pages treat SHIPPED and DELIVERED like PAID.
- Admin pages (client/src/pages/admin/*): plain, noindex, no motion. Lenis is bypassed with data-lenis-prevent on the admin root, and PageTransition skips the curtain for /admin.
- Admin API responses never include the order lookup token or the payment reference. Customer addresses are shown only to the admin.
- New env vars (API project): ADMIN_EMAIL, ADMIN_PASSWORD_HASH, optional ADMIN_SESSION_HOURS, TURNSTILE_SECRET. Client: optional VITE_TURNSTILE_SITE_KEY.
  Run `npm run indexes` again (adds AdminSession and LoginAttempt indexes).
- Applied with docs/phase8/apply.mjs (patches existing files, idempotent). Tested with scripts: all admin routes 401 without a cookie, forged/operator input 400,
  scrypt login, CSRF guard, validators. NOT tested: real login against MongoDB, the admin pages in a browser, Turnstile, the Vercel cookie rewrite.
- Needs the adversarial review from the build plan (after phases 7, 8 and 10).
