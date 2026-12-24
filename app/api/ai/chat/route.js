import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Conversation from '@/models/Conversation';
import Message from '@/models/Message';
import { getCurrentUser } from '@/lib/auth';
import { ok, readJson, handleError, checkRate, zodFail, aiFail } from '@/lib/api';
import { aiChatSchema as chatSchema } from '@/lib/validation';
import { chatReplyDetailed } from '@/services/aiService';
import { isAiConfigured, aiStatus } from '@/lib/gemini';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const user = await getCurrentUser();
  if (!user) return ok({ conversations: [], messages: [], configured: isAiConfigured(), ai: aiStatus(), mode: isAiConfigured() ? 'ai' : 'basic' });

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get('conversationId');
    const conversations = await Conversation.find({ user: user.id }).sort({ lastMessageAt: -1 }).limit(20).lean();

    let messages = [];
    let activeId = null;
    if (conversationId && mongoose.isValidObjectId(conversationId)) {
      const conversation = await Conversation.findOne({ _id: conversationId, user: user.id }).lean();
      if (conversation) {
        activeId = String(conversation._id);
        messages = await Message.find({ conversation: conversation._id }).sort({ createdAt: 1 }).limit(60).lean();
      }
    } else if (conversations.length) {
      activeId = String(conversations[0]._id);
      messages = await Message.find({ conversation: conversations[0]._id }).sort({ createdAt: 1 }).limit(60).lean();
    }

    return ok({
      conversations: serialize(conversations),
      messages: serialize(messages),
      conversationId: activeId,
      configured: isAiConfigured(),
      ai: aiStatus(),
      mode: isAiConfigured() ? 'ai' : 'basic',
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req) {
  const user = await getCurrentUser();
  const limited = checkRate(req, 'ai-chat', {
    limit: user ? 30 : 8,
    windowMs: 10 * 60 * 1000,
    key: user?.id || 'guest',
  });
  if (limited) return limited;

  try {
    const { body, error } = await readJson(req);
    if (error) return error;
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const { message, conversationId } = parsed.data;

    // Guests can try the assistant. Only signed-in users get saved conversation history.
    if (!user) {
      const result = await chatReplyDetailed([], message, { actor: null, req });
      return ok({ reply: result.reply, conversationId: null, guest: true, mode: result.mode, aiUsed: result.aiUsed, label: result.label });
    }

    await connectDB();
    let conversation = null;
    if (conversationId && mongoose.isValidObjectId(conversationId)) {
      conversation = await Conversation.findOne({ _id: conversationId, user: user.id });
    }
    const isNew = !conversation;
    if (!conversation) conversation = await Conversation.create({ user: user.id, title: 'New conversation' });

    const recent = await Message.find({ conversation: conversation._id }).sort({ createdAt: -1 }).limit(10).lean();
    const history = recent.reverse().map((m) => ({ role: m.role, content: m.content }));

    await Message.create({ conversation: conversation._id, role: 'user', content: message });
    const result = await chatReplyDetailed(history, message, { actor: user, req });
    const reply = result.reply;
    await Message.create({ conversation: conversation._id, role: 'assistant', content: reply });

    const update = { lastMessageAt: new Date() };
    if (isNew || conversation.title === 'New conversation') update.title = message.slice(0, 60);
    await Conversation.updateOne({ _id: conversation._id }, { $set: update });

    return ok({ reply, conversationId: String(conversation._id), mode: result.mode, aiUsed: result.aiUsed, label: result.label });
  } catch (error) {
    const aiResponse = aiFail(error);
    if (aiResponse) return aiResponse;
    return handleError(error);
  }
}
