import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { hashPassword } from '../services/adminAuth.js';

// Creates the admin login. Usage (from the server folder):
//   npm run admin:hash -- you@example.com
// It asks for the password (hidden), hashes it with scrypt and writes
// ADMIN_EMAIL and ADMIN_PASSWORD_HASH into server/.env. The password itself is never stored.
const email = String(process.argv[2] || '').trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  console.error('Usage: npm run admin:hash -- you@example.com');
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => rl.output.write(muted ? '*' : s);
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    muted = true;
  });
}

const first = await askHidden('New admin password (12+ characters): ');
if (first.length < 12 || first.length > 200) {
  console.error('The password must be between 12 and 200 characters.');
  process.exit(1);
}
const second = await askHidden('Repeat the password: ');
if (first !== second) {
  console.error('The two passwords do not match.');
  process.exit(1);
}

const hash = await hashPassword(first);
const envPath = path.resolve(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  console.error('server/.env not found. Create it first (copy .env.example).');
  process.exit(1);
}

let text = fs.readFileSync(envPath, 'utf8');
const eol = text.includes('\r\n') ? '\r\n' : '\n';
for (const [key, value] of [['ADMIN_EMAIL', email], ['ADMIN_PASSWORD_HASH', hash]]) {
  const re = new RegExp(`^${key}=.*$`, 'm');
  if (re.test(text)) text = text.replace(re, () => `${key}=${value}`);
  else text += `${text.length && !text.endsWith('\n') ? eol : ''}${key}=${value}${eol}`;
}
fs.writeFileSync(envPath, text);
console.log('Saved ADMIN_EMAIL and ADMIN_PASSWORD_HASH to server/.env.');
console.log('Copy the same two values into the Vercel API project (Settings > Environment Variables), then redeploy.');
