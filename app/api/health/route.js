import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import { ok } from '@/lib/api';
import { isAiConfigured, aiModel } from '@/lib/gemini';
import { isEmailConfigured } from '@/lib/email';
import { isCloudinaryConfigured } from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();
    return ok({
      status: 'ok',
      database: 'connected',
      ai: isAiConfigured() ? `configured (${aiModel()})` : 'not configured',
      email: isEmailConfigured() ? 'configured' : 'not configured (links shown in development)',
      uploads: isCloudinaryConfigured() ? 'cloudinary' : 'local disk',
      time: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[health] Database check failed:', error.message);
    return ok({ status: 'degraded', database: 'disconnected' }, { status: 503 });
  }
}
