import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { env } from '../config/env.js';
import { AdminSession } from '../models/AdminSession.js';
import { LoginAttempt } from '../models/LoginAttempt.js';

const scrypt = promisify(crypto.scrypt);

export const COOKIE_NAME = 'linea_admin';
const HASH_RE = /^scrypt\.(\d+)\.(\d+)\.(\d+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/;
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest();

// ---- password hashing (Node's built-in scrypt, no extra package) -----------

export async function hashPassword(password) {
  const N = 16384;
  const r = 8;
  const p = 1;
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64, { N, r, p, maxmem: 64 * 1024 * 1024 });
  return `scrypt.${N}.${r}.${p}.${salt.toString('base64url')}.${key.toString('base64url')}`;
}

async function verifyHash(password, stored) {
  const m = HASH_RE.exec(stored);
  if (!m) return false;
  const N = Number(m[1]);
  const r = Number(m[2]);
  const p = Number(m[3]);
  if (N > 65536 || r > 16 || p > 4) return false;
  const expected = Buffer.from(m[5], 'base64url');
  const key = await scrypt(password, Buffer.from(m[4], 'base64url'), expected.length, {
    N,
    r,
    p,
    maxmem: 128 * 1024 * 1024,
  });
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

let dummy;
const dummyHash = () => (dummy ??= hashPassword('not-the-password-' + crypto.randomBytes(8).toString('hex')));

// Always does one scrypt run, even for the wrong email, so timing does not
// reveal whether the email was right. Digests are compared in constant time.
export async function checkCredentials(email, password) {
  const emailOk = crypto.timingSafeEqual(sha256(email.trim().toLowerCase()), sha256(env.ADMIN_EMAIL));
  const passOk = await verifyHash(password, emailOk ? env.ADMIN_PASSWORD_HASH : await dummyHash());
  return emailOk && passOk;
}

// ---- sessions -----------------------------------------------------------------

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export async function createSession() {
  const token = crypto.randomBytes(32).toString('base64url');
  await AdminSession.create({
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + env.ADMIN_SESSION_HOURS * 3600 * 1000),
  });
  return token;
}

export async function findSession(token) {
  if (!TOKEN_RE.test(token)) return null;
  return AdminSession.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }).lean();
}

export async function destroySession(token) {
  if (!TOKEN_RE.test(token)) return;
  await AdminSession.deleteOne({ tokenHash: hashToken(token) });
}

// ---- cookie (parsed by hand, no cookie-parser package) ---------------------------

export function readCookie(req, name = COOKIE_NAME) {
  const header = req.headers.cookie;
  if (typeof header !== 'string') return '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

const cookieFlags = () => `Path=/api/admin; HttpOnly; SameSite=Strict${env.NODE_ENV === 'production' ? '; Secure' : ''}`;

export function setSessionCookie(res, token) {
  res.append('Set-Cookie', `${COOKIE_NAME}=${token}; ${cookieFlags()}; Max-Age=${env.ADMIN_SESSION_HOURS * 3600}`);
}

export function clearSessionCookie(res) {
  res.append('Set-Cookie', `${COOKIE_NAME}=; ${cookieFlags()}; Max-Age=0`);
}

// ---- failed-login lockout, stored in MongoDB ---------------------------------------

const WINDOW_MS = 15 * 60 * 1000;
const LIMIT_PER_IP = 8;
const LIMIT_ALL = 40;
const ipKey = (ip) => `ip:${crypto.createHash('sha256').update(String(ip)).digest('hex')}`;

export async function loginBlocked(ip) {
  const docs = await LoginAttempt.find({ key: { $in: [ipKey(ip), 'all'] }, expiresAt: { $gt: new Date() } }).lean();
  return docs.some((d) => d.count >= (d.key === 'all' ? LIMIT_ALL : LIMIT_PER_IP));
}

// One atomic upsert: counts up inside the window, or starts a new window.
async function bump(key) {
  const now = new Date();
  await LoginAttempt.updateOne(
    { key },
    [
      {
        $set: {
          count: { $cond: [{ $gt: ['$expiresAt', now] }, { $add: [{ $ifNull: ['$count', 0] }, 1] }, 1] },
          expiresAt: { $cond: [{ $gt: ['$expiresAt', now] }, '$expiresAt', new Date(now.getTime() + WINDOW_MS)] },
        },
      },
    ],
    { upsert: true }
  );
}

export async function recordFailure(ip) {
  await Promise.all([bump(ipKey(ip)), bump('all')]);
}

export async function clearFailures(ip) {
  await LoginAttempt.deleteOne({ key: ipKey(ip) });
}

// ---- Cloudflare Turnstile: enforced only when TURNSTILE_SECRET is set ----------------

export async function verifyTurnstile(token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  if (typeof token !== 'string' || token.length < 1 || token.length > 2048) return false;
  try {
    const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
    if (ip) form.set('remoteip', String(ip));
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json();
    return data.success === true;
  } catch {
    return false;
  }
}
