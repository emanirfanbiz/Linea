// Pre-ship check. Run from the repo root before you make the repo public or call the project done:
//   node scripts/ship-check.mjs
// It never prints a secret value, only where something was found.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
let fails = 0;
let warns = 0;
const pass = (m) => console.log(`PASS  ${m}`);
const fail = (m) => {
  fails += 1;
  console.log(`FAIL  ${m}`);
};
const warn = (m) => {
  warns += 1;
  console.log(`WARN  ${m}`);
};

const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
if (git('rev-parse', '--is-inside-work-tree').stdout?.trim() !== 'true') {
  console.error('Run this from the repo root (a git repository).');
  process.exit(1);
}

// Patterns that look like a real secret. Placeholders such as <user>:<password> do not match.
// Each has a JavaScript version (for files) and a POSIX version (git log -G does not understand \s).
const SECRETS = [
  ['MongoDB connection string with a password', 'mongodb(\\+srv)?://[^:<>\\s/]+:[^@<>\\s]+@', 'mongodb(\\+srv)?://[^:<> /]+:[^@<> ]+@'],
  ['Stripe key', 'sk_(live|test)_[A-Za-z0-9]{10,}', 'sk_(live|test)_[A-Za-z0-9]{10,}'],
  ['Stripe webhook secret', 'whsec_[A-Za-z0-9]{10,}', 'whsec_[A-Za-z0-9]{10,}'],
  ['admin password hash', 'scrypt\\.[0-9]+\\.[0-9]+\\.[0-9]+\\.[A-Za-z0-9_-]{16,}\\.[A-Za-z0-9_-]{16,}', 'scrypt\\.[0-9]+\\.[0-9]+\\.[0-9]+\\.[A-Za-z0-9_-]{16,}\\.[A-Za-z0-9_-]{16,}'],
  // an .env style line: NAME=<long value>. Code like "const NAME = process.env.NAME" does not match.
  ['secret set to a long value', '^(DEMO_PAYMENT_SECRET|TURNSTILE_SECRET|JWT_SECRET|ADMIN_PASSWORD_HASH)=[A-Za-z0-9_.+/-]{16,}', '^(DEMO_PAYMENT_SECRET|TURNSTILE_SECRET|JWT_SECRET|ADMIN_PASSWORD_HASH)=[A-Za-z0-9_.+/-]{16,}'],
];

// ---- 1. files that must not be tracked -----------------------------------------
{
  const tracked = git('ls-files').stdout.split('\n').filter(Boolean);
  const forbidden = tracked.filter(
    (f) => /(^|\/)\.env($|\.)/.test(f) && !/\.env\.example$/.test(f)
      || /(^|\/)(node_modules|dist)\//.test(f)
      || /(^|\/)event\.json$/.test(f)
  );
  if (forbidden.length) fail(`tracked files that should be ignored: ${forbidden.slice(0, 8).join(', ')}`);
  else pass('no .env, node_modules, dist or event.json files are tracked');

  // ---- 2. secrets in the current files ------------------------------------------
  const hits = [];
  for (const file of tracked) {
    if (/\.(webp|jpg|jpeg|png|gif|ico|woff2?|zip|pdf|lock)$/i.test(file) || /package-lock\.json$/.test(file)) continue;
    const full = path.join(root, file);
    if (!fs.existsSync(full) || fs.statSync(full).size > 2_000_000) continue;
    const text = fs.readFileSync(full, 'utf8');
    for (const [label, js] of SECRETS) {
      if (new RegExp(js, 'm').test(text)) hits.push(`${file} (${label})`);
    }
  }
  if (hits.length) fail(`possible secrets in tracked files: ${hits.join('; ')}`);
  else pass('no secret-looking values in tracked files');
}

// ---- 3. secrets anywhere in the git history -------------------------------------
{
  const found = new Set();
  for (const [label, , ere] of SECRETS) {
    const r = git('log', '--all', '--oneline', '-G', ere);
    for (const line of (r.stdout || '').split('\n').filter(Boolean)) found.add(`${line.slice(0, 7)} (${label})`);
  }
  if (found.size) {
    fail(`secret-looking text exists in history, commits: ${[...found].slice(0, 8).join('; ')}`);
    console.log('      Deleting a commit does not remove it from clones. Rotate that secret (new value, delete the old one).');
  } else pass('no secret-looking text anywhere in the git history');
}

// ---- 4. the built client must not contain secrets --------------------------------
{
  const dist = path.join(root, 'client/dist');
  if (!fs.existsSync(dist)) warn('client/dist not found: run "npm run build" in client, then run this check again');
  else {
    const bad = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.(js|css|html|map)$/.test(e.name)) {
          const text = fs.readFileSync(full, 'utf8');
          for (const [label, js] of SECRETS) if (new RegExp(js, 'm').test(text)) bad.push(`${path.relative(root, full)} (${label})`);
          if (/DEMO_PAYMENT_SECRET|ADMIN_PASSWORD_HASH|MONGODB_URI/.test(text)) bad.push(`${path.relative(root, full)} (server variable name)`);
        }
      }
    };
    walk(dist);
    if (bad.length) fail(`client bundle contains: ${bad.join('; ')}`);
    else pass('built client bundle contains no secrets or server variable names');
  }
}

// ---- 5. env example files must be empty templates ---------------------------------
for (const rel of ['server/.env.example', 'client/.env.example']) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) {
    warn(`${rel} is missing`);
    continue;
  }
  const filled = fs
    .readFileSync(p, 'utf8')
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=.{20,}$/.test(l))
    .map((l) => l.split('=')[0]);
  if (filled.length) fail(`${rel} has long values filled in for: ${filled.join(', ')}`);
  else pass(`${rel} looks like an empty template`);
}

// ---- 6. docs: placeholders and screenshots ------------------------------------------
{
  const docs = ['README.md', ...fs.readdirSync(path.join(root, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`)]
    .filter((f) => fs.existsSync(path.join(root, f)));
  const left = [];
  const missingImages = [];
  for (const rel of docs) {
    const text = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const m of text.matchAll(/\{\{[A-Z0-9_]+\}\}/g)) left.push(`${rel}: ${m[0]}`);
    for (const m of text.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^https?:/.test(target)) continue;
      if (!fs.existsSync(path.join(root, path.dirname(rel), target))) missingImages.push(`${rel}: ${target}`);
    }
  }
  if (left.length) fail(`placeholders still in the docs: ${left.join(', ')}`);
  else pass('no {{PLACEHOLDER}} left in README or docs');
  if (missingImages.length) fail(`images referenced but missing: ${missingImages.join(', ')}`);
  else pass('every image linked from the docs exists');
}

// ---- 7. deployment config -------------------------------------------------------------
{
  const p = path.join(root, 'client/vercel.json');
  if (!fs.existsSync(p)) fail('client/vercel.json is missing');
  else {
    const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
    const rewrites = cfg.rewrites ?? [];
    const api = rewrites.find((r) => String(r.source).startsWith('/api'));
    const spa = rewrites.find((r) => r.destination === '/index.html' || r.destination === '/');
    if (api && /^https:\/\//.test(api.destination)) pass('client rewrites /api to an https API host');
    else fail('client/vercel.json has no /api rewrite to an https host');
    if (spa) pass('client has the single-page-app fallback (so /admin and /order links survive a refresh)');
    else fail('client/vercel.json has no SPA fallback rewrite');
  }
}

// ---- 8. dependency audit (needs internet) -----------------------------------------------
for (const dir of ['client', 'server']) {
  const r = spawnSync('npm', ['audit', '--omit=dev', '--audit-level=high'], {
    cwd: path.join(root, dir),
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  if (r.status === 0) pass(`npm audit (${dir}): no high or critical issues in production dependencies`);
  else if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|network|audit endpoint/i.test(out) && !/vulnerabilit/i.test(out)) warn(`npm audit (${dir}) could not reach the registry: run it yourself`);
  else fail(`npm audit (${dir}) reports high or critical issues: run "npm audit" in ${dir} and read it`);
}

console.log(`\n${fails} failed, ${warns} warnings`);
process.exit(fails ? 1 : 0);
