import mongoose from 'mongoose';
import { ensureDemoAdmin } from './demoAdmin.js';

const MONGODB_URI = process.env.MONGODB_URI;

const globalCache = globalThis;
if (!globalCache.__foodbridgeMongoose) {
  globalCache.__foodbridgeMongoose = { conn: null, promise: null };
}
const cached = globalCache.__foodbridgeMongoose;

export async function connectDB() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not set. Add your MongoDB connection string to .env.local.');
  }
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      })
      .catch((error) => {
        cached.promise = null;
        throw error;
      });
  }

  cached.conn = await cached.promise;
  await ensureDemoAdmin();
  return cached.conn;
}

export function dbState() {
  return mongoose.connection.readyState;
}
