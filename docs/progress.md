# LINEA progress
Current phase: 1
Done phases: 0
Decisions: zero budget (free tiers only); payments undecided
           (Stripe unavailable in Pakistan); photos processed 3:4 WebP;
           catalog.json exists; I paste code by hand (no coding agent)
Packages installed: none yet
Known issues: none
Photos: assets/ (temporary) holds processed products/ + covers/ + catalog.json;
move to client/public in Phase 1. 22 products, 5 covers. credits.md in docs/.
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
- Local run: `server` -> `npm run dev` (needs `server/.env`, git-ignored), `client` -> `npm run dev`.- NOTE: `docs/LINEA_SPEC_v4.pdf` in this repo is currently a copy of the BUILD PLAN, not the backend spec.
  Spec sections 10 to 12 (folders, API contract, models) were not available at the start of Phase 2.
  Do not assume any spec details. Ask the owner.## Phase 2: Database, seed and read API (done when seed + curl tests pass locally and live)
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
  `assets/products/`; Phase 4 must copy them to `client/public/products/`.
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
- Not verified at the time of writing: browser rendering, Lighthouse, real-device checks.- Design decision (owner): buttons are fully rounded (pill, rounded-full) instead of the prototype's square buttons. Change it only in ui/Button.jsx.