import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Order } from '../models/Order.js';
import { AdminSession } from '../models/AdminSession.js';
import { LoginAttempt } from '../models/LoginAttempt.js';

// Production does not auto-build indexes, so run this once per database
// (and again after a phase that adds models): npm run indexes
await mongoose.connect(env.MONGODB_URI);
await Order.syncIndexes();
await AdminSession.syncIndexes();
await LoginAttempt.syncIndexes();
console.log('Indexes ready: orders, admin sessions, login attempts');
await mongoose.disconnect();
