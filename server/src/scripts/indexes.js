import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Order } from '../models/Order.js';

await mongoose.connect(env.MONGODB_URI);
await Order.syncIndexes();
console.log('Order indexes ready');
await mongoose.disconnect();