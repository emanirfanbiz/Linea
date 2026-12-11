# LINEA project rules (keep this file under 200 lines)

<important>
SECURITY (apply to every task, never skip)
1. Packages: never add a dependency without asking me first. Before suggesting a package, verify it exists
   and is established (`npm view <name>`: maintainer, weekly downloads, repo). Never invent package names.
   Pin exact versions (no ^). Prefer built-in or already-installed code.
2. Secrets: never put keys, tokens or connection strings in code, logs, errors or the client. Environment
   variables only. Only VITE_ variables reach the browser and must never hold secrets. Keep .env.example
   updated with empty values. If you see a secret in code, stop and tell me.
3. .gitignore exists before the first commit and includes: .env*, node_modules, dist, .claude/sessions/,
   .codex/sessions/, local agent settings files.
4. Auth is checked on the server only (requireAdmin on the whole /api/admin router). No client-side
   checks as protection. No custom crypto. Passwords only as bcrypt hashes.
5. Validate every request body, query and param on the server. Reject unknown fields. Reject non-string
   values where a string is expected (blocks Mongo operator injection like {"$gt":""}).
6. Prices, totals, stock and order status come from the database or the payment provider, never from the browser.
7. Never log users, sessions, tokens, request bodies or env values. Send generic error messages to clients.
8. Public forms (contact, newsletter, admin login): rate limit + Cloudflare Turnstile, token verified on the
   server. The Turnstile secret lives in env only.
9. Always use helmet, restrict CORS to my own origin, rate-limit login, checkout, contact and newsletter.
10. Payment webhook: raw body, verify signature, idempotent updates.
11. Render user text as plain text only (no dangerouslySetInnerHTML).
</important>

STACK
- JavaScript only, no TypeScript. Client: React 18 + Vite + React Router 6 + Tailwind CSS v4 (tokens in
  index.css with @theme) + motion (import from motion/react) + lenis.
- Server: Node + Express 4 (ES modules) + Mongoose + MongoDB Atlas. Payments: undecided (Stripe is blocked
  for my country; do not build payment code until I choose a provider).
- Folder structure and API contract: docs/LINEA_SPEC_v4.pdf sections 10 to 12. Do not change them without asking.
- Design: docs/LINEA_Website_Prototype.pdf is the source of truth (tokens page 1, screens pages 2 to 8,
  motion page 9). It REPLACES the color tokens in spec v4 section 7.
- Colors only: black #0A0A0B, graphite #1C1C1F, oxblood #2D070C, burgundy #4E0D18, crimson #8E1B27,
  signal red #C8202F, rose #E9CFCF, white, ash #F4F3F2, gold #D29D5E (tiny details only). Font: Inter.
- Animate transform, opacity and clip-path only. MotionConfig reducedMotion="user". Max 4 React Bits
  pieces, no WebGL, no Three.js.

WORKFLOW
- One phase per task. Plan first: read CLAUDE.md and the files I name, ask me 3 to 5 clarifying questions
  about edge cases and security, propose a plan, and WAIT for my approval before writing code.
- Give complete files with their paths, the exact commands to run, and how I verify the result.
- Explain each new file in 2 lines.
- When finished, list every security-relevant change and anything you were unsure about.
  Never claim the code is "secure". Say what was and was not checked.
