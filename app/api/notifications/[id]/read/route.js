import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Notification from '@/models/Notification';
import { requireUser, ok, fail, handleError } from '@/lib/api';
import { serialize } from '@/lib/serialize';

export async function POST(req, { params }) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return fail('Notification not found.', 404);

    await connectDB();
    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: auth.user.id },
      { $set: { read: true, readAt: new Date() } },
      { new: true }
    ).lean();
    if (!notification) return fail('Notification not found.', 404);

    return ok({ notification: serialize(notification) });
  } catch (error) {
    return handleError(error);
  }
}
