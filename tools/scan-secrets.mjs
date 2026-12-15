#!/usr/bin/env node
// LINEA secrets scan. Looks for passwords, keys and connection strings in
//   1. every file git tracks,
//   2. the WHOLE git history (a deleted secret is still in old commits),
//   3. optionally the built website (client/dist), which is public.
// It never prints a full secret, only the first few characters.
//
//   node tools/scan-secrets.mjs              tracked files + history
//   node tools/scan-secrets.mjs --dist       also scan client/dist (run npm run build in client first)
//
// No packages needed. Run from the repo root. Exit code 1 if anything is found.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const checkDist = process.argv.includes('--dist');

const PATTERNS = [
  { name: 'MongoDB connection string with a password', re: /mongodb(?:\+srv)?:\/\/[^\s:@/'"<>]+:[^\s@/'"<>]{3,}@/g, skip: (m) => /<|\$\{|%7B|your|password|xxxx/i.test(m) },
  { name: 'Stripe or similar secret key', re: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{10,}/g },
  { name: 'Webhook signing secret (whsec_)', re: /\bwhsec_[A-Za-z0-9]{10,}/g },
  { name: 'Private key block', re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g },
  { name: 'Admin password hash (scrypt)', re: /scrypt\.\d+\.\d+\.\d+\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{40,}/g },
  { name: 'Secret assigned a real-looking value', re: /\b(?:DEMO_PAYMENT_SECRET|TURNSTILE_SECRET|JWT_SECRET|SESSION_SECRET|PAYMENT_WEBHOOK_SECRET|ADMIN_PASSWORD)\s*[=:]\s*['"]?[A-Za-z0-9._\-+/=]{20,}/g },
  { name: 'AWS access key id', re: /\bAKIA[0-9A-Z]{16}\b/g },
];

const mask = (s) => `${s.slice(0, 6)}… (${s.length} chars)`;
const findings = [];
const seen = new Set();

function scanText(text, where) {
  for (const p of PATTERNS) {
    p.re.lastIndex = 0;
    for (const m of text.matchAll(p.re)) {
      if (p.skip?.(m[0])) continue;
      const key = `${p.name}|${m[0]}|${where.split('@')[0]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      findings.push({ where, type: p.name, sample: mask(m[0]) });
    }
  }
}

const git = (args, opts = {}) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024, ...opts });

// ---- 0. is this a git repository?
try {
  git(['rev-parse', '--is-inside-work-tree']);
} catch {
  console.error('Run this from inside the git repository (the linea folder).');
  process.exit(2);
}

// ---- 1. tracked files
console.log('Scanning tracked files...');
const tracked = git(['ls-files', '-z']).split('\0').filter(Boolean);
const trackedEnv = tracked.filter((f) => /(^|\/)\.env($|\.)/.test(f) && !/\.env\.example$/.test(f));
for (const f of trackedEnv) findings.push({ where: f, type: 'An .env file is tracked by git', sample: '(file name only)' });

const SKIP_FILE = /(^|\/)(package-lock\.json|.*\.(webp|png|jpe?g|gif|ico|woff2?|pdf|zip|mp4))$/i;
for (const f of tracked) {
  if (SKIP_FILE.test(f) || /\.env\.example$/.test(f) || !existsSync(f)) continue;
  try {
    if (statSync(f).size > 2_000_000) continue;
    scanText(readFileSync(f, 'utf8'), f);
  } catch { /* unreadable, skip */ }
}

// ---- 2. whole history (added lines only)
console.log('Scanning git history (this can take a moment)...');
const log = spawnSync('git', ['log', '--all', '-p', '--no-color', '--no-ext-diff', '--format=commit %h'], { encoding: 'utf8', maxBuffer: 1024 * 1024 * 1024 });
if (log.status === 0) {
  let commit = '?';
  let file = '?';
  for (const line of log.stdout.split('\n')) {
    if (line.startsWith('commit ')) commit = line.slice(7, 14);
    else if (line.startsWith('+++ b/')) file = line.slice(6);
    else if (line.startsWith('+') && !line.startsWith('+++')) {
      if (/package-lock\.json$/.test(file) || /\.env\.example$/.test(file)) continue;
      scanText(line, `history ${commit}:${file}`);
    }
  }
} else {
  console.log('Could not read the git history (skipping).');
}

// ---- 3. the built site (public)
if (checkDist) {
  console.log('Scanning client/dist...');
  const root = 'client/dist';
  if (!existsSync(root)) {
    console.log('client/dist not found: run "npm run build" in client first.');
  } else {
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(js|css|html|map|json|txt)$/.test(name)) {
          const text = readFileSync(full, 'utf8');
          scanText(text, `dist ${full}`);
          // Names of server-only settings should never appear in browser code.
          for (const word of ['DEMO_PAYMENT_SECRET', 'MONGODB_URI', 'ADMIN_PASSWORD_HASH', 'TURNSTILE_SECRET', 'PAYMENT_WEBHOOK_SECRET']) {
            if (text.includes(word)) findings.push({ where: `dist ${full}`, type: 'Server-only setting name inside the browser bundle', sample: word });
          }
        }
      }
    };
    walk(root);
  }
}

// ---- report
console.log('');
if (findings.length === 0) {
  console.log('No secrets found.');
  process.exit(0);
}
console.log(`FOUND ${findings.length} possible secret(s):\n`);
for (const f of findings) console.log(`- ${f.type}\n    where:  ${f.where}\n    sample: ${f.sample}`);
console.log('\nIf one is real: rotate it now (make a new one and delete the old one). Removing the commit does not help,');
console.log('the old value is still in git history and on every clone.');
process.exit(1);
