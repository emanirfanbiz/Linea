import mongoose from 'mongoose';
import { env } from '../config/env.js';

// Serverless-safe connection: one connection per warm function instance,
// reused across requests instead of reconnecting every time.
const cache = (globalThis.__lineaMongo ??= { conn: null, promise: null });

export async function connectDb() {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    mongoose.set('strictQuery', true);
    cache.promise = mongoose.connect(env.MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 5,
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null; // allow a retry on the next request
    throw err;
  }
  return cache.conn;
}

// Express middleware: make sure the database is connected before the route runs.
export async function withDb(_req, _res, next) {
  try {
    await connectDb();
    next();
  } catch (err) {
    next(err);
  }
}