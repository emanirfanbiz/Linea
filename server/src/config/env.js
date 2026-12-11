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

if (problems.length > 0) {
  console.error('Invalid environment configuration:');
  for (const p of problems) console.error(` - ${p}`);
  process.exit(1);
}

export const env = Object.freeze({ NODE_ENV, PORT, CLIENT_URL, TRUST_PROXY, MONGODB_URI });