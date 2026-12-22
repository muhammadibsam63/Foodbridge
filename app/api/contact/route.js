import { connectDB } from '@/lib/mongodb';
import ContactMessage from '@/models/ContactMessage';
import { contactSchema } from '@/lib/validation';
import { ok, readJson, handleError, checkRate, zodFail } from '@/lib/api';
import { NOTIFICATION_TYPES } from '@/lib/constants';
import { notifyAdmins } from '@/lib/notifications';

export async function POST(req) {
  const limited = checkRate(req, 'contact', { limit: 5, windowMs: 60 * 60 * 1000 });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);

    await connectDB();
    await ContactMessage.create(parsed.data);
    await notifyAdmins({
      type: NOTIFICATION_TYPES.ADMIN_ALERT,
      title: 'New contact message',
      message: `${parsed.data.name}: ${parsed.data.subject}`,
      link: '/admin/activity',
    });
    return ok({ success: true, message: 'Thank you. Your message was received. Our team replies within one working day.' }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
