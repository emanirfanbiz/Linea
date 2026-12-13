import fs from 'node:fs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Order } from '../models/Order.js';
import { provider } from '../payments/index.js';

// For the webhook tests: prints a valid signature header and writes event.json.
const token = String(process.argv[2] || '');
if (!token) {
  console.error('Usage: npm run demo:sign -- <order token from the /checkout/pay/ address>');
  process.exit(1);
}

await mongoose.connect(env.MONGODB_URI);
const order = await Order.findOne({ token }).lean();
await mongoose.disconnect();
if (!order) {
  console.error('No order with that token');
  process.exit(1);
}

const { body, signature } = provider.buildSignedEvent(order);
fs.writeFileSync('event.json', body);
console.log('Wrote event.json. Signature header (valid for 5 minutes):');
console.log(`x-linea-signature: ${signature}`);
