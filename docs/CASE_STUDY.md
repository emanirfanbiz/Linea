# LINEA case study

## Summary

LINEA is a fine-jewelry store I built from scratch to learn how a complete e-commerce site fits together: a design system with careful motion, a catalog, a cart, a checkout that handles stock correctly, an order lifecycle and an admin area. It is a demo store. The payment step is simulated, and I chose that on purpose after hitting a real constraint (see decision 4).

**Stack:** React 18, Vite, Tailwind CSS v4, Express 4, MongoDB Atlas, Vercel. Plain JavaScript.

## Goal and constraints

I wanted a project that goes past a pretty front page and deals with the parts that break in real shops: two people buying the last item, prices being tampered with in the browser, an abandoned checkout holding stock forever, an admin area that must stay private.

The constraints shaped most of the decisions:

- **Zero budget.** Free tiers only (Vercel, MongoDB Atlas, Cloudflare Turnstile).
- **No payment gateway available.** Stripe does not support businesses registered in Pakistan.
- **Serverless hosting.** The API runs as one Vercel function, so there are no background timers and each instance has its own memory.
- **One developer, learning as I go.** Work was split into phases, and every phase had a "done when" line that had to be true before I committed.

## How I worked

I planned the build as twelve vertical slices, so the back end and front end grew together and something worked at the end of every phase: scaffold and first deploy, database and read API, design system, landing page, shop and product pages, cart, checkout and orders, admin, forms and polish, hardening, and shipping. Security was a gate in every phase, not a final step. I used an AI assistant to plan and draft code, and I pasted, ran, tested and fixed it by hand.

## Key decisions

**1. The server owns the truth.** Money is stored as whole cents. The browser's bag holds only product ids, size ids and quantities. Every name, price and stock number comes back from `POST /api/cart/validate`, and checkout re-prices everything from the database. A tampered price in the browser changes nothing.

**2. Strict input validation instead of a schema library.** Plain validator functions reject unknown fields and any non-string where a string is expected. That blocks operator injection like `{"$gt":""}` without adding a dependency. I also switched the query parser to Node's plain one so `?a[$gt]=` never turns into an object.

**3. Atomic stock reservation.** Each size is reserved with one conditional update that only succeeds if enough stock is left and the price still matches. If a later line fails, earlier lines are given back. Each line carries a `reserved` flag that is flipped before stock is returned, so a line can be restocked at most once even if two requests race. Orders are written before stock moves, so a crash leaves a pending order that expiry cleans up, and the worst case is a lost piece, never an invented one.

**4. A payment provider interface with a demo provider.** Stripe was off the table, so I built the whole order system behind a small provider interface and wrote a demo provider. The payment page has no card fields. The server signs a "payment succeeded" event with an HMAC and applies it through the same function a real webhook would call, with raw-body verification, a time window and constant-time comparison. The update from `PENDING` to `PAID` is conditional, so replaying an event changes nothing. When a real gateway becomes available, one file changes.

**5. Designed for serverless.** There are no timers, so expired orders are released lazily the next time anyone checks out or opens an order page. The database connection is cached per instance. In-memory rate limiters are weak when every instance counts separately, so the admin login uses failure counters stored in MongoDB that all instances share.

**6. A small, careful admin.** One account in environment variables, a scrypt password hash (Node's built-in, no new package), random session tokens in an httpOnly SameSite cookie with only their hash stored, and one guard on the whole admin router. Products are archived, never deleted. Product photos can only be chosen from a fixed list of existing photo sets, because uploads would need a paid service and free-form paths would be a risk.

**7. A motion budget.** Everything animates with one easing curve. Only `transform`, `opacity` and `clip-path` move (height only in accordions), there is no WebGL, and reduced-motion settings switch effects off. The admin area has no smooth scroll and no page transitions at all.

## Problems I hit

- **Hosting.** The first plan used Render for the API, which asked for a card. I moved the API to a Vercel serverless function instead. An early deploy then failed with `Cannot find package 'express'` because I had overwritten `package.json` by hand and lost its `dependencies` block. I now only change dependencies through `npm install --save-exact`.
- **Locked-out API.** Vercel's deployment protection also covered the API project, so the site loaded but every product, count and image from the API failed. Opening the production domain of the API fixed it, with previews staying private.
- **An invisible section.** The category tiles never appeared. The reveal animation started with the tile fully clipped, and a fully clipped element never counts as "in view", so the animation never fired. I watched an unclipped wrapper and animated the clipped child instead.
- **A cropped hero.** My first fix for a cropped cover photo made it worse, because the extra overhang for the parallax moved the image out of view. The final fix puts the overhang only on the side each panel drifts away from.
- **Heavy images on phones.** Every card loaded a 366 KB photo plus a hidden hover image. Adding a small variant with `srcset` (83 KB) and skipping the hover image on touch devices cut the weight a lot.

## Results

- A complete path from first visit to a paid demo order and an admin who can ship it.
- A repeatable check, `scripts/smoke-live.mjs`, that runs a full purchase and the security checks against any running copy of the site. It has been checked against deliberately broken mock servers, so it fails when it should.
- A pre-publish check, `scripts/ship-check.mjs`, that scans files and git history for secrets, finds leftover placeholders, and audits dependencies.
- Lighthouse scores and the known limitations are listed in the [README](../README.md).

## What I would do next

- Add a real payment gateway behind the existing provider interface, and a sending domain for order emails.
- Put a shared store behind the rate limiters, and add a Content-Security-Policy that fits the final set of scripts.
- Automate the smoke test in CI against every preview deployment.
- Pre-render product pages so link previews work per page.
- Replace the photo list with real uploads once there is storage budget.

## What I learned

The interesting bugs were never in the layout. They were in the gaps between steps: what happens if two requests arrive together, if a process dies halfway, if the browser lies, or if the platform has no timers. Writing the checks that try to break the site, then watching them fail against deliberately broken servers, taught me more than building the happy path did.
