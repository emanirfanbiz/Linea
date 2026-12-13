const problems = [];

const NODE_ENV = process.env.NODE_ENV || 'development';
if (!['development', 'production', 'test'].includes(NODE_ENV)) {
  problems.push('NODE_ENV must be development, production or test');
}

const PORT = Number(process.env.PORT || 5000);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  problems.push('PORT must be an integer between 1 and 65535');
}

let CLIENT_URL = '';
try {
  const url = new URL(process.env.CLIENT_URL || '');
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
  CLIENT_URL = url.origin; // normalised, no trailing slash or path
} catch {
  problems.push('CLIENT_URL must be a valid http(s) URL, e.g. http://localhost:5173');
}

const TRUST_PROXY = Number(process.env.TRUST_PROXY || 0);
if (!Number.isInteger(TRUST_PROXY) || TRUST_PROXY < 0 || TRUST_PROXY > 5) {
  problems.push('TRUST_PROXY must be an integer between 0 and 5');
}

// Checked for shape only. The value is never printed anywhere.
const MONGODB_URI = process.env.MONGODB_URI || '';
if (!/^mongodb(\+srv)?:\/\/\S+$/.test(MONGODB_URI)) {
  problems.push('MONGODB_URI must start with mongodb:// or mongodb+srv:// (value hidden)');
}
// Checked for length only. The value is never printed anywhere.
const DEMO_PAYMENT_SECRET = process.env.DEMO_PAYMENT_SECRET || '';
if (DEMO_PAYMENT_SECRET.length < 32) {
  problems.push('DEMO_PAYMENT_SECRET must be at least 32 characters (value hidden)');
}

const ORDER_TTL_MINUTES = Number(process.env.ORDER_TTL_MINUTES || 31);
if (!Number.isInteger(ORDER_TTL_MINUTES) || ORDER_TTL_MINUTES < 1 || ORDER_TTL_MINUTES > 120) {
  problems.push('ORDER_TTL_MINUTES must be an integer between 1 and 120');
}
// Admin login (Phase 8). Optional: without both values the admin is simply switched off.
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || '';
if (ADMIN_EMAIL && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ADMIN_EMAIL)) {
  problems.push('ADMIN_EMAIL must be an email address');
}
if (ADMIN_PASSWORD_HASH && !/^scrypt\.\d+\.\d+\.\d+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(ADMIN_PASSWORD_HASH)) {
  problems.push('ADMIN_PASSWORD_HASH has the wrong format, create it with npm run admin:hash (value hidden)');
}
const ADMIN_ENABLED = Boolean(ADMIN_EMAIL && ADMIN_PASSWORD_HASH);

const ADMIN_SESSION_HOURS = Number(process.env.ADMIN_SESSION_HOURS || 8);
if (!Number.isInteger(ADMIN_SESSION_HOURS) || ADMIN_SESSION_HOURS < 1 || ADMIN_SESSION_HOURS > 72) {
  problems.push('ADMIN_SESSION_HOURS must be an integer between 1 and 72');
}

// Cloudflare Turnstile secret. Optional: the check is enforced only when it is set.
const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET || '';

if (problems.length > 0) {
  console.error('Invalid environment configuration:');
  for (const p of problems) console.error(` - ${p}`);
  process.exit(1);
}

export const env = Object.freeze({
  NODE_ENV, PORT, CLIENT_URL, TRUST_PROXY, MONGODB_URI, DEMO_PAYMENT_SECRET, ORDER_TTL_MINUTES,
  ADMIN_EMAIL, ADMIN_PASSWORD_HASH, ADMIN_ENABLED, ADMIN_SESSION_HOURS, TURNSTILE_SECRET,
});