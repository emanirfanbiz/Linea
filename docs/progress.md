# LINEA progress
Current phase: 5
Done phases: 1, 2, 3, 4 (Phase 0 partly skipped, see Phase 1 deviations)
Decisions: zero budget (free tiers only); payments undecided
           (Stripe unavailable in Pakistan); photos processed 3:4 WebP;
           catalog.json exists; I paste code by hand (no coding agent)
Packages installed: motion, lenis, @fontsource-variable/inter (no new packages in Phase 4)
Known issues: search and all shop/product links lead to NotFound until Phase 5 (see Phase 4 notes)
Photos: `assets/` is the source (processed products/ + covers/ + catalog.json). Copies live in
client/public/products and client/public/covers since Phase 4. 22 products, 5 covers. credits.md in docs/.

## Phase 1: Scaffold, safety baseline, first deploy (DONE once the two final checks pass)

### What exists
- Monorepo: `client/` (Vite + React 18 + React Router 6 + Tailwind v4) and `server/` (Express 4, ES modules).
- `.gitignore` and both `.env.example` files were committed first. No secrets in git.
- Server: helmet, CORS locked to CLIENT_URL, global rate limit (300 per 15 min), 10kb JSON body limit,
  env validation in `server/src/config/env.js` (reports names only, never values), generic error handler,
  `GET /api/health`. No dotenv; local dev uses Node's `--env-file=.env`.
- Client: Tailwind `@theme` tokens from prototype page 1 in `client/src/index.css`,
  placeholder Home (giant LINEA on burgundy) and NotFound pages.
- All dependencies pinned to exact versions (no ^). Lock files committed.
- Live: client on Vercel (project root `client`), API on Vercel (project root `server`).
  `client/vercel.json` rewrites `/api/:path*` to the API project (`https://linea-server-seven.vercel.app`),
  with an SPA fallback and basic security headers.

### Deviations from the build plan (the prototype's design is unchanged)
1. **The API is on Vercel, not Render.** Render asked for a card. Express runs as one Vercel serverless
   function: `server/api/index.js` exports `createApp()`, and `server/vercel.json` rewrites all paths to
   `/api`. Local dev still uses `src/index.js` with `app.listen`. Framework preset on the API project is
   "Other". There are two Vercel projects from one repo.
   Wherever CLAUDE.md or the build plan mention Render, read "the Vercel API project".
2. `TRUST_PROXY=1` is set on the API but NOT verified (traffic passes through two Vercel layers).
   Re-check in Phase 10.
3. The rate limiter uses in-memory counters, so counts are per serverless instance and weaker than on a
   single server. Revisit before Phases 7 and 8. A shared store needs a new dependency, so ask first.
4. No Content-Security-Policy yet (needs Stripe and Turnstile). Planned for Phase 10.
5. Phase 0 skipped: Stripe account and a password manager (free tier of Bitwarden recommended).
   Stripe is needed from Phase 7.
6. `LINEA_SPEC_v4.pdf` could not be read when Phase 1 was written. The folder structure came from the
   existing repo tree, not spec section 12. Check the real spec before Phase 2.

### Notes for the next agent
- Serverless: cache the Mongoose connection across invocations (Phase 2). No in-process timers or cron.
  Expired checkout sessions must be released via the Stripe webhook (Phase 7). The webhook route must be
  mounted before `express.json()` (marked in `app.js`).
- Env variables on the API project: NODE_ENV, CLIENT_URL (exact client origin, no trailing slash),
  TRUST_PROXY. Never set PORT. Changing a variable needs a redeploy.
- Windows PowerShell: use `curl.exe`, not `curl`.
- Lesson learned: a `server/package.json` missing its `dependencies` block caused a Vercel 500
  (`Cannot find package 'express'`). Never overwrite package.json by hand. Use `npm install --save-exact`.
- Local run: `server` -> `npm run dev` (needs `server/.env`, git-ignored), `client` -> `npm run dev`.
- NOTE: `docs/LINEA_SPEC_v4.pdf` in this repo is currently a copy of the BUILD PLAN, not the backend spec.
  Spec sections 10 to 12 (folders, API contract, models) were not available at the start of Phase 2.
  Do not assume any spec details. Ask the owner.

## Phase 2: Database, seed and read API (done when seed + curl tests pass locally and live)
- Models: `Product` only (categories are a constant list in `config/constants.js`, counts come from an aggregate).
  Money in whole cents (`priceCents`, `compareAtCents`). Sizes are subdocuments; each size `_id` is the
  future cart `variantId`. Stock is per size. Metal is a product attribute (`color`), not a variant.
  Archived products never reach public routes.
- Public routes: GET /api/categories, GET /api/products, GET /api/products/:slug.
  Query params: category, material, color, stone, size (comma lists, max 6), minPrice, maxPrice (WHOLE
  DOLLARS in the URL), availability=in-stock, featured=true, sort=top|price-asc|price-desc|newest,
  limit (1-48, default 12), page (1-100). Empty values are rejected, so omit unused params.
  Response: { items, total, page, limit, pages }. All errors: 400 { error: 'Invalid request' }.
- Validation: plain functions in `validators/index.js`. Unknown keys and non-string values are rejected.
  `app.set('query parser','simple')` so `?a[$gt]=` never becomes a nested object.
- DB connection is cached per serverless instance (`db/connect.js`). Production does not auto-build
  indexes; `seed` runs `syncIndexes()`.
- Seed: 12 products from `assets/catalog.json` (5 rings, 2 bracelets, 2 necklaces, 3 earrings, 2 on sale,
  3 featured). `npm run seed` refuses a non-empty collection; `npm run seed -- --reset` wipes ALL products.
- ASSUMPTIONS (real backend spec was not available, check against it if it turns up): schema design,
  field names, query param names, seed prices (prototype values where shown, others invented).
- Image paths in the database look like `/products/rings/x-1.webp`. The files still live in
  `assets/products/`; Phase 4 copied them to `client/public/products/`.
- `MONGODB_URI` is now REQUIRED on startup (also on Vercel). Atlas network access is 0.0.0.0/0
  (Vercel has no fixed IPs); the DB user has readWrite on `linea` only. Review in Phase 10.

## Phase 3: Design system and motion foundation (done when /styleguide, curtain and reduced motion all check out)
- Added dependencies (exact versions): motion, lenis, @fontsource-variable/inter (self-hosted Inter, font family "Inter Variable").
- Tokens in client/src/index.css (@theme). One extra colour beyond the prototype palette: instock #1F6F4A (prototype "In stock" text).
- Components: layout/{Header,AnnouncementBar,MobileMenu,Footer,Layout,Wordmark}, ui/{Button,Input(+Select),Badge(+StockBadge),Skeleton,Accordion}, motion/{MotionProvider,SmoothScroll,PageTransition,Reveal,TextReveal,Parallax}.
- Every public page wraps its content in <Layout headerVariant="transparent|solid">. Transparent pages handle their own top spacing (header block = --header-h, 6rem).
- Header takes bagCount/onBagClick: wire to the cart in Phase 6. Footer newsletter is NOT built: Phase 9.
- App routes use <PageTransition>{(location) => <Routes location={location}>...}</PageTransition>. Query-string-only changes do not play the curtain.
- SmoothScroll exposes useSmoothScroll() {stop,start,scrollToTop}. Pause it while the bag drawer is open (Phase 6). Admin must pass disabled (Phase 8).
- /styleguide exists, is noindex and unlinked. Nav items without a page are plain text or point to /shop (placeholders).
- TextReveal blur is off by default (not on the transform/opacity/clip-path list).
- Not verified at the time of writing: browser rendering, Lighthouse, real-device checks.
- Design decision (owner): buttons are fully rounded (pill, rounded-full) instead of the prototype's square buttons. Change it only in ui/Button.jsx.

## Phase 4: Landing page (done when it matches prototype pages 2 and 8, hero not lazy, staggered categories work)

### What exists
- Home page `client/src/pages/Home.jsx`: `<Layout headerVariant="transparent">` with Cover, Categories and Popular on a burgundy
  wrapper, then Contact on oxblood. Footer comes from Layout. `document.title` is set in a `useEffect`
  (react-helmet-async arrives in Phase 5).
- New files in `client/src/components/home/`: `Cover.jsx`, `Categories.jsx`, `Popular.jsx`, `Contact.jsx`, `PillLink.jsx`.
- New files in `client/src/lib/`: `api.js` (`getJson` with abort support) and `products.js` (`normalizeProduct`,
  `normalizeCategories`, `formatPrice`). All guesses about API field names live in `products.js` only.
- Photos copied from `assets/` to `client/public/products/` and `client/public/covers/`. `assets/` is kept as the source.
- Cover (M2, M3): left panel `products/rings/open-halo-ring-1.webp`, right panel `covers/dolphin-set-on-model-portrait-*.webp`
  (800 and 1600 srcset). Both are eager with `fetchPriority="high"`, never lazy. Burgundy curtains lift left then right
  (+0.15 s). Panels drift in opposite directions (+/-40 px) and the wordmark moves -12% on scroll. Two panels side by side on mobile too.
- Categories (M4, M5): four tiles (rings, bracelets, necklaces, earrings), column offsets 0/90/0/90, clip-path wipe
  (0.8 s, stagger 0.12 s), opposite parallax per column. Piece counts come from `GET /api/categories`; the tiles
  still work if that request fails. Tiles link to `/shop?category=<slug>`.
- Popular (M6, M7): tabs All/Rings/Bracelets/Necklaces/Earrings with a shared `layoutId` pill. Each tab refetches
  `GET /api/products?sort=top&limit=7[&category=...]`. 7 cards plus the "Fresh twist" promo tile in slot 3. Skeletons use the
  existing `.skeleton` class, plus error and empty states. Hover crossfades the second photo. Badges are real data only
  ("Sale" if compareAtCents > priceCents, "Only N left" if total stock is 1 to 3). Cards link to `/product/:slug`.
- Contact: UI only. Floating labels and underline fill use transform only. Submit calls `preventDefault` and does nothing.
  No fake success message. Placeholder contact details are still in there (hello@linea.com, "Your city, by appointment").
- Nav simplified (owner decision): `NAV_LINKS` is now Collections, Popular, New In, Gifts in `client/src/config/nav.js`.
  Footer columns are Shop, Help, About. Plain-text footer items still have no `to`.
- Mobile menu (`MobileMenu.jsx`) is now a slim left drawer: `w-[min(80vw,20rem)]`, dimmed backdrop (tap to close), 17px links, slide-in
  0.4 s. Escape, focus trap, focus return and scroll lock are unchanged. Links also call `onClose`.
- Search: `components/layout/SearchBar.jsx` (two variants: "header" underlined field, "drawer" pill field with 16px text).
  Desktop (lg+) shows it left of the bag button in `Header.jsx`. Phones show it at the top of the drawer, under the logo row.
  Submitting navigates to `/shop?q=<text>` (trimmed, max 60 characters, empty does nothing) and closes the drawer.
- Responsive pass on the landing page (done by reading the code, to be verified at 360, 390, 768, 1024, 1440, 1920 px):
  Cover headline bottom offset capped at `min(28vw, 11rem)`, wordmark capped at `min(16vw, 15rem)`; Categories and Popular headings
  stack on phones; tile CTA shows "Shop" only below `sm`; promo tile text is 15px on phones; tab pills have `min-h-11`;
  Contact inputs are 16px on phones, the send button is full width on phones; section paddings reduced below `sm`/`lg`.
- Image weight: first product photo gets `srcSet` (`-1-sm.webp` vs `-1.webp`) via `normalizeProduct().thumb`, with
  `sizes="(min-width: 1024px) 23vw, 50vw"`. The hover (second) photo is `display: none` on touch devices
  (`[@media(hover:hover)]:block`), so phones do not fetch it. Cover left image also has a `srcSet`.
  File sizes measured: open-halo-ring-1 366 KB, -sm 83 KB; dolphin 800w 129 KB, 1600w 408 KB.
  `IMG_FULL_W` and `IMG_SM_W` in `lib/products.js` hold the pixel widths. [Write the real widths here once you have them.]

### Deviations and decisions
1. **Contact/newsletter backend is NOT built.** The form is UI only until Phase 9 (honeypot, rate limit, Turnstile, M8 check animation).
2. **Heart button and quick-add bar are NOT on the cards.** Both are Phase 5 (quick add) or later (wishlist is outside the plan).
3. **No M6 grid re-order animation.** Tab changes remount the grid with a staggered fade-up (keyed by tab), to stay inside the effect budget.
4. **Prototype badges "Trending" and "Best seller" are dropped.** They need data we do not have.
5. **Popular uses `sort=top`, not `featured=true`.** Only 3 seed products are featured, so the grid would be too small.
   Tabs refetch with `limit=7`.
6. **Pill buttons come from `PillLink.jsx`** (home only). It is not the `ui/Button.jsx` component, so the pill look is defined in two
   places. Consolidate in Phase 5 or 9.
7. **Necklace tile uses `covers/heart-initial-chain-necklace-portrait-800.webp`.** Change it if another cover is the real necklace photo.
8. Catalog: 22 products exist in `assets/`, but the seed creates 12 and some photos repeat across products.
9. **Mobile menu is a drawer, not full screen** (owner decision). Phase 3's full-screen black menu with large headings was replaced.
10. **Search has no results yet.** `/shop?q=` shows NotFound until Phase 5. The API also rejects unknown query keys, so
    `GET /api/products?q=...` returns 400 today.
11. **No search icon in the phone header.** On phones, search lives only inside the drawer (owner decision).
12. **Nav items changed from the prototype** (owner decision): Collections, Popular, New In, Gifts. The build plan says to keep the
    prototype's items; this is deliberate, do not undo it. Gifts and Popular share a target for now.

### Fixes made while testing
- Cover: the dolphin photo was cropped at the top. The first fix (`-inset-y-10` plus `object-top`) made it worse. The final fix:
  each panel's drift layer overhangs only on the side it drifts away from (left panel: top, right panel: bottom), and the dolphin
  image uses `object-top`. Drift directions are left = down, right = up.
- Categories: tiles never appeared because `whileInView` sat on an element that starts fully clipped. `Tile` now uses
  `useInView` on an unclipped wrapper and animates the clip-path on the inner element (reduced motion: plain fade).
- Product cards loaded the 366 KB full photo plus a hidden hover photo on phones. Fixed with the `srcSet` and the hover-only second image.
- Local dev: product cards need the API. Either run `server` (`npm run dev`) or proxy `/api` to
  `https://linea-server-seven.vercel.app` in `client/vite.config.js` (`changeOrigin: true`). [Note which one you used here.]

### Notes for the next agent
- Product and category JSON field names in `lib/products.js` were guesses. Check them against the real API output before Phase 5.
  Phase 5 needs the same product shape, so reuse `normalizeProduct` instead of writing a second mapper.
- `/shop` and `/product/:slug` do not exist yet. Every tile, card, nav link, search submit and the promo link ("sculpted-wave-ring")
  shows NotFound until Phase 5. Confirm that the promo slug exists in the seed.
- Phase 5 must read these query params: `category`, `sort` (top, newest, price-asc, price-desc), `featured=true` and `q`.
  Nav and footer already link to the first three, and the search bar sends `q`.
- Phase 5 must add a `q` search param to the API: a plain validator (string, 1 to 60 characters, unknown keys still rejected) and a safe
  match (escape regex characters, or a text index). Ask the owner before adding it, since it changes the API contract.
- Product photos other than the first have no `-sm` version, so `thumb` is only set for the first image. Products that do not follow the
  `-1.webp` / `-1-sm.webp` naming fall back to the full file.
- Search inputs are 16px on phones on purpose (iPhone Safari zooms on smaller text). Keep that for any new form field.
- Header "active link" underline matches `pathname + search` exactly, so Popular and Gifts (same target) are not both underlined.
- The first-load cover curtain and the M10 page curtain can both play when returning to Home. Revisit if it feels like too much.
- "Contact us" in the footer is plain text. It needs a hash-scroll helper to jump to `#contact` (the section has that id).
- Cover timings were never measured, and the 40 px drift overhang matches the 40 px drift amount. Change both together.

### Not verified at the time of writing
- Lighthouse (hero LCP), real-device checks at 390 px, keyboard-only pass, OS reduced-motion pass on the whole page.
- That the dolphin crop and the Categories fix look right at 1440 px, 1024 px and 390 px.
- The responsive edits, the drawer and the search bar were not tested in a real browser at the widths listed above.
- Overflow check to run at every width: `document.documentElement.scrollWidth > innerWidth` should be `false`.
- Network tab check at 390 px: card photos should be about 83 KB, with no second card photo requested.
## Phase 5: Category page and product page (built, not yet verified in browser; deploy together with Phase 6)
- Routes: /shop (URL-driven filters: category, material, stone, color, size, minPrice, maxPrice, availability=in-stock, featured=true, sort) and /product/:slug.
- Filter state lives only in the URL. lib/catalog.js parseShopParams whitelists keys and values (mirrors server validators); only whitelisted values reach /api/products. Page size 8, "Load more" appends (page is not in the URL).
- New files: lib/catalog.js, hooks/{useCatalog,usePageMeta}.js, components/shop/*, components/product/*, pages/{Shop,Product}.jsx. lib/products.js fixed (card detail line now uses labels).
- Titles: usePageMeta hook, no helmet package. Client-rendered, so social link previews will not see them.
- Add to bag and Quick add are NOT wired: ProductInfo takes an onAdd prop and ProductCard an onQuickAdd prop, both undefined until Phase 6. Do not deploy Phase 5 alone.
- Metal: one read-only swatch (each product has one metal). Zoom lightbox uses scale/fade, not the prototype's shared-layout expansion.
- Placeholder content to replace: care text, shipping/returns text on the product page.
- Facet counts exist for categories only. Stone and size filter lists are hard-coded in lib/catalog.js.
- Search bar in the header exists but has no backend (no `q` param in the API).
- Not verified: browser rendering, 390/768/1024/1440 px layout, keyboard pass, Lighthouse.## Phase 5: Category page and product page (built, not yet verified in browser; deploy together with Phase 6)
- Routes: /shop (URL-driven filters: category, material, stone, color, size, minPrice, maxPrice, availability=in-stock, featured=true, sort) and /product/:slug.
- Filter state lives only in the URL. lib/catalog.js parseShopParams whitelists keys and values (mirrors server validators); only whitelisted values reach /api/products. Page size 8, "Load more" appends (page is not in the URL).
- New files: lib/catalog.js, hooks/{useCatalog,usePageMeta}.js, components/shop/*, components/product/*, pages/{Shop,Product}.jsx. lib/products.js fixed (card detail line now uses labels).
- Titles: usePageMeta hook, no helmet package. Client-rendered, so social link previews will not see them.
- Add to bag and Quick add are NOT wired: ProductInfo takes an onAdd prop and ProductCard an onQuickAdd prop, both undefined until Phase 6. Do not deploy Phase 5 alone.
- Metal: one read-only swatch (each product has one metal). Zoom lightbox uses scale/fade, not the prototype's shared-layout expansion.
- Placeholder content to replace: care text, shipping/returns text on the product page.
- Facet counts exist for categories only. Stone and size filter lists are hard-coded in lib/catalog.js.
- Search bar in the header exists but has no backend (no `q` param in the API).
- Not verified: browser rendering, 390/768/1024/1440 px layout, keyboard pass, Lighthouse.
## Phase 6: Cart (built, not verified in browser; deploy together with Phase 5)
- Bag state: context/CartProvider.jsx (+ cartContext.js, lib/cart.js). Only productId, variantId (size _id) and quantity are stored, key `linea.cart.v1`, sanitized on load (max 20 lines, qty 1-10). Synced across tabs.
- POST /api/cart/validate (routes/cart.js, services/cart.js, validators/index.js validateCartBody): exact fields only, hex ids, qty 1-10, no duplicates, max 20 lines. Prices, names, images and stock come from the DB. Returns { items, removed, subtotalCents, freeShippingThresholdCents (10000) }. Read-only: it does NOT reserve stock (Phase 7). Own limiter 60/min per instance.
- Client revalidates after every change (250 ms debounce); server-lowered quantities and removed lines are applied back and shown as a notice.
- components/cart/BagDrawer.jsx: spring slide, free-shipping bar, rolling numbers, focus trap, Lenis paused. Checkout is DISABLED until payments are decided (Phase 7).
- Layout.jsx passes bagCount/onBagClick to Header. Product page onAdd and Shop card onQuickAdd are wired. Quick add only for one-size products.
- Search: /shop?q=... (server `q` param, max 60 chars, letters/digits/space/'/-; all words must match name, description, stone, material or category; regex-escaped). Shown as a chip; "Clear all" clears it.
- OPEN DECISION: payment provider (Stripe is unavailable in Pakistan). Needed before Phase 7.
- Not verified: browser rendering, 390/1440 layouts, keyboard pass, Atlas archived-product test, live deploy.
## Phase 7: Checkout and orders with a DEMO payment provider (built, not verified)
- Owner decision: no real payments (Stripe unavailable in Pakistan). US store, USD, United States only, no emails, no newsletter checkbox.
- Server: models Order + Counter (order numbers from #1001), services/orders.js (atomic stock, lifecycle, payment events), validators/checkout.js,
  routes checkout/orders/webhooks, payments/{index,demoProvider}.js (HMAC-SHA256 signed events, 5 minute tolerance), scripts indexes.js and signEvent.js.
- Flow: POST /api/checkout creates a PENDING order, then reserves stock line by line (one conditional $inc each, price must still match) with undo.
  /checkout/pay/:token shows the demo payment page; POST /api/checkout/:token/demo-pay makes the SERVER sign and apply the event (browser cannot forge it).
  /order/:token polls up to 10 s and clears the bag when PAID. Lookups use the random token only.
- Expiry: ORDER_TTL_MINUTES (default 31). No timers: expired orders are released lazily on each checkout and order lookup. Product pages may show
  held stock until the next checkout or lookup. A daily Vercel cron could sweep too (optional).
- New env vars (API project): DEMO_PAYMENT_SECRET (>= 32 chars), ORDER_TTL_MINUTES. Run `npm run indexes` once per database.
- When a real gateway exists: replace payments/demoProvider.js and delete the demo-pay route.
- Webhook route is mounted before express.json() in app.js.
- Footer links work: /info/:slug pages and /#contact scroll. Stripe wording replaced with "Secure checkout".
- Not verified: everything above in a browser, the test checklist, Atlas indexes in production. Needs the adversarial review from the build plan.
## Phase 9: Contact, newsletter, polish (built, not verified in browser)
- Server: models/Message.js, models/Subscriber.js (unique email, indexes always auto-built), validators/forms.js, services/turnstile.js, routes/contact.js (5/15 min per instance, honeypot field `website`, duplicate suppression 10 min, Turnstile only if TURNSTILE_SECRET is set), routes/newsletter.js (same answer for new and existing emails), routes/inbox.js (admin lists, mount behind the admin guard).
- Stored messages are plain text only. Message bodies may contain < and >; name/email are strictly limited.
- Client: lib/forms.js, components/Turnstile.jsx (needs VITE_TURNSTILE_SITE_KEY), home/ContactForm.jsx, layout/NewsletterForm.jsx, admin/InboxMessages.jsx and InboxSubscribers.jsx, public/robots.txt.
- GOTCHA: TURNSTILE_SECRET set on the API without VITE_TURNSTILE_SITE_KEY on the client = every form submission rejected. Set both or neither. Phase 10 CSP must allow challenges.cloudflare.com (script and frame).
- No emails are sent. The contact form only stores messages.
- Polish items to apply/measure: cache headers in vercel.json, og tags in index.html, lazy-loaded rare routes, Lighthouse on Home/Shop/Product.
## Phase 11: Ship and document (documents and scripts written; the live checks are yours)
- Added README.md (overview, features, how checkout works, security, setup, env table, scripts, known limitations, credits), docs/CASE_STUDY.md,
  docs/DEPLOYMENT.md (two Vercel projects, env vars per project, protection settings, uptime monitors, verification checklist, rotation, rollback),
  docs/screenshots/CAPTURE.txt (names of the 8 screenshots).
- scripts/smoke-live.mjs: full demo purchase plus security checks against any running site (node scripts/smoke-live.mjs <client-url> [--no-purchase]).
  Leaves one PAID demo order and takes one piece out of stock. Checkout is rate limited, so wait 15 minutes between runs.
- scripts/ship-check.mjs: secrets in files and git history, client bundle, empty .env examples, leftover {{PLACEHOLDERS}}, missing screenshots,
  vercel.json rewrites, npm audit. Never prints a secret value.
- The README still has {{PLACEHOLDERS}} for: LIVE_URL, REPO_URL, LH_HOME, LH_SHOP, LH_PRODUCT, ADMIN_ACCESS, CSP_STATUS, TRUST_PROXY_STATUS.
  ship-check fails until they are filled in and the 8 screenshots exist.
- Payments are a demo (no Stripe): the "Stripe test card" and "Stripe webhook registered to the API host" items of the build plan do not apply.
  The payment event endpoint exists (/api/webhooks/payment) for a future gateway.
- Admin changes (non-GET) work only from CLIENT_URL (Origin check), so preview deployments cannot change data. This is intended.
- Done when (build plan): a full test purchase works on the live URL (run smoke-live.mjs and the manual checklist in docs/DEPLOYMENT.md);
  README and case study are done (no placeholders left, ship-check passes).
- Not verified at the time of writing: the live site, Lighthouse numbers, the Vercel protection settings and the uptime monitors (all need your accounts).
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
