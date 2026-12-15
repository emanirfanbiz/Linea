# LINEA

A fine-jewelry web store: a React storefront, an Express and MongoDB API, a working cart and checkout with a **demo** payment step, and a private admin area.

> **This is a learning and portfolio project, not a real shop.** Nothing is sold, no card is ever entered and no money moves. Please use fake details if you place a test order.

**Live demo:** {{https://shopatlinea.vercel.app}}

## Screenshots

| Home (desktop) | Home (mobile) |
|---|---|
| ![Home on desktop](docs/screenshots/home-desktop.png) | ![Home on mobile](docs/screenshots/home-mobile.png) |

| Shop | Product |
|---|---|
| ![Shop with filters](docs/screenshots/shop.png) | ![Product page](docs/screenshots/product.png) |

| Bag | Checkout |
|---|---|
| ![Bag drawer](docs/screenshots/bag.png) | ![Checkout page](docs/screenshots/checkout.png) |

| Order confirmation | Admin |
|---|---|
| ![Order confirmation](docs/screenshots/confirmation.png) | ![Admin dashboard](docs/screenshots/admin.png) |

## What it does

**For shoppers**

- A landing page with a two-panel animated cover, four category tiles and a "most loved pieces" grid.
- A shop with filters and sorting that live in the address bar, so any view can be shared.
- Product pages with a size picker that disables sold-out sizes.
- A bag drawer that remembers your items after a refresh. Only product ids and quantities are saved in the browser. Names, prices and stock are always fetched from the server.
- A checkout (United States, USD, flat $8 shipping under $100, free from $100), a demo payment step, and an order confirmation page.
- A contact form and a newsletter sign-up.
- Respect for "reduce motion" settings, keyboard navigation and small screens.

**For the owner (`/admin`)**

- Log in with a single admin account.
- Create, edit and archive products (never delete), with a size and stock editor.
- See orders, look at one in detail, and move it through shipped, delivered, refunded or cancelled.
- A small dashboard: revenue, orders by status, the last seven days and low-stock items.

## How checkout works

1. The bag sends only `productId`, `variantId` and `quantity` to the server, which answers with the real name, price and stock.
2. `POST /api/checkout` validates every field, re-prices the order from the database and writes a `PENDING` order.
3. Stock is then reserved one size at a time with a single atomic database update. If a later line fails, the earlier ones are given back.
4. The **demo payment page** has one Pay button and no card fields. The server plays the role of a payment gateway: it signs a "payment succeeded" event with an HMAC and applies it through the same code a real webhook would use. The browser can never mark an order paid.
5. The order moves from `PENDING` to `PAID` with a conditional update, so replaying the same event changes nothing.
6. An order that is not paid within 31 minutes expires and its stock is released exactly once.
7. The confirmation page finds the order by a long random token (never the order number) and checks for up to 10 seconds.

Why a demo gateway? Stripe does not support businesses registered in Pakistan, and this project has a zero budget. The payment code sits behind a small provider interface (`server/src/payments/`), so a real gateway would replace one file.

## Tech stack

| Area | Tools |
|---|---|
| Client | React 18, Vite, React Router 6, Tailwind CSS v4, `motion`, `lenis`, Inter (self-hosted) |
| Server | Node.js, Express 4 (ES modules), Mongoose, MongoDB Atlas, helmet, cors, express-rate-limit |
| Hosting | Vercel (two projects: the client, and the API as one serverless function) |
| Language | Plain JavaScript, no TypeScript |

Dependencies are pinned to exact versions and the lock files are committed.

## Security

- Every request body, query and parameter is validated on the server. Unknown fields and non-string values are rejected, which stops operator injection such as `{"$gt":""}`. Query strings are parsed with Node's plain parser, so `?a[$gt]=` never becomes an object.
- Prices, totals, stock and order status always come from the database, never from the browser. Money is stored as whole cents.
- Stock is taken with atomic conditional updates, so two buyers cannot take the last piece.
- The payment event endpoint uses the raw body, an HMAC signature, a five-minute time window and constant-time comparison.
- Admin login: the password is hashed with scrypt (Node's built-in), compared in constant time, and one hash is always computed so timing does not reveal whether the email exists. Sessions are random tokens in an httpOnly, SameSite=Strict cookie, and only the token's SHA-256 is stored, so logging out really revokes it. A single `requireAdmin` guards the whole `/api/admin` router, changes also need a custom header and a matching Origin, and failed logins are counted in the database so the lockout holds across serverless instances.
- helmet, CORS limited to the site's own origin, rate limits on login, checkout, contact and newsletter, a 10 kb body limit, and generic error messages. Request bodies, users and tokens are never logged.
- No secrets in the repository or the browser bundle. Only `VITE_` variables reach the client and none of them is a secret.
- User text is rendered as plain text. There is no `dangerouslySetInnerHTML`.

No site is unhackable. This is a demo store, and it should get a human security review before it ever takes real money.

## Getting started

You need Node.js 22 LTS or newer and a free MongoDB Atlas cluster.

```bash
git clone {{https://github.com/emanirfanbiz/Linea}}
cd linea
```

**1. Server**

```bash
cd server
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Fill in `server/.env`:

| Variable | Required | What it is |
|---|---|---|
| `CLIENT_URL` | yes | Exact origin of the client, no trailing slash. Locally `http://localhost:5173` |
| `MONGODB_URI` | yes | Your Atlas connection string |
| `DEMO_PAYMENT_SECRET` | yes | 32+ random characters. Create one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `ORDER_TTL_MINUTES` | no | How long a pending order holds stock. Default 31 |
| `TRUST_PROXY` | no | Number of proxies in front of the API. 0 locally, 1 on Vercel |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` | for admin | Created for you by `npm run admin:hash` (see below) |
| `ADMIN_SESSION_HOURS` | no | Admin session length. Default 8 |
| `TURNSTILE_SECRET` | no | Cloudflare Turnstile secret. The check is enforced only when this is set |

`server/.env.example` is the full list. Never set `PORT` on Vercel.

```bash
npm run seed                                 # 12 products with sizes and stock
npm run indexes                              # builds the order and admin indexes
npm run admin:hash -- you@example.com        # asks for a password, writes the admin login to .env
npm run dev                                  # API on http://localhost:5000
```

**2. Client**

```bash
cd client
npm install
npm run dev                                  # http://localhost:5173
```

The client dev server forwards `/api` to the local API (see `client/vite.config.js`). To use the live API instead, point that proxy at it.

**3. Try it**

Add a piece to the bag, check out with fake details, press **Pay** on the demo payment page, and watch the order appear at `/admin` once you log in.

### Scripts

| Where | Command | What it does |
|---|---|---|
| server | `npm run dev` | API with auto-restart |
| server | `npm run seed` | Fill an empty database (`-- --reset` wipes all products first) |
| server | `npm run indexes` | Create database indexes (production does not build them on its own) |
| server | `npm run admin:hash -- <email>` | Create the admin login |
| server | `npm run images` | Rebuild the list of photo sets the admin can pick |
| server | `npm run demo:sign -- <order token>` | Sign a payment event to test the webhook |
| client | `npm run dev` / `build` / `preview` | Develop, build, preview the production build |
| repo | `node scripts/smoke-live.mjs <url>` | A full test purchase and security checks against a running site |
| repo | `node scripts/ship-check.mjs` | Secrets, placeholders and config check before publishing |

## Testing

There is no unit test suite. Instead the project has:

- **`scripts/smoke-live.mjs`**, which places a demo order through the real API and checks the shop, the admin lock, webhook signatures, CORS, tampering attempts (extra fields, operator objects, client-side prices, negative quantities), stock holding and release, and idempotent payment.
- **The manual checklist** in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
- **Lighthouse** on a production build (mobile): Home {{92}}, Shop {{89}}, Product {{96}}, as Performance / Accessibility / Best Practices / SEO.

## Deployment

Two Vercel projects are built from this one repository: `client/` (the static site) and `server/` (the API as a single serverless function). Steps, environment variables, protection settings and the uptime check are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Demo admin access

{{ADMIN_ACCESS}}

## Known limitations

- **Payments are a demo.** No real gateway, no refunds of money (a refund is only an order status), and no confirmation emails (a sending domain would be needed).
- **United States only**, in dollars, with flat shipping.
- **Rate limits** in memory count per serverless instance, so they are weaker than on one server. The admin login lockout is stored in the database and does not have this weakness.
- **Held stock is released lazily.** There are no timers on serverless, so an expired order is released the next time anyone checks out or opens an order page. Until then the piece can look unavailable.
- **The stock editor sets an exact number.** If a customer reserves stock in the same second you save, your number can overwrite theirs.
- **Single admin account**, and admin changes work only on the production domain, because they check the request origin. Preview deployments are read-only for the admin.
- **Link previews are not per page.** The site is rendered in the browser, so social networks show one preview image for every link.
- **The database allows connections from any IP address**, because Vercel has no fixed addresses. The database user has access to one database only.
- **Content-Security-Policy:** {{CSP_STATUS}}.
- **Proxy trust (`TRUST_PROXY`):** {{1}}.
- **Out of scope on purpose:** customer accounts, reviews, discount codes and wishlists.

## Project structure

```
client/                      React app (Vite)
  src/components/            layout, motion, ui, home, cart, checkout, admin
  src/pages/                 Home, Shop, Product, Checkout, Order, Info, admin/*
  src/lib/                   api helpers, catalog, cart logic, checkout rules
server/
  src/config/                env checks, constants
  src/models/                Product, Order, Counter, AdminSession, LoginAttempt, ...
  src/routes/                public routes, checkout, orders, webhooks, admin/
  src/services/              cart pricing, orders and stock, admin auth
  src/payments/              the demo provider (replace this for a real gateway)
  src/validators/            plain validation functions
  src/scripts/               seed, indexes, admin:hash, images, demo:sign
scripts/                     smoke-live.mjs, ship-check.mjs
docs/                        DEPLOYMENT.md, CASE_STUDY.md, progress.md, credits.md
```

## Credits

- Photographs are from Unsplash photographers. See [`docs/credits.md`](docs/credits.md).
- The layout was inspired by Mejuri and Missoma. This project is not affiliated with either brand.
- Typeface: Inter, self-hosted through Fontsource.
- Animation: [`motion`](https://motion.dev) and [`lenis`](https://lenis.darkroom.engineering).

## License

All rights reserved unless a `LICENSE` file says otherwise. The code is public so it can be read and reviewed.
