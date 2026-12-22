'use client';

import { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { apiFetch } from '@/utils/api';
import { cn } from '@/utils/cn';

const SUGGESTIONS = ['How do I donate food?', 'How does pickup verification work?', 'How do I register my organization?'];

export default function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [configured, setConfigured] = useState(true);
  const [error, setError] = useState('');
  const [guest, setGuest] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    if (!historyLoaded) {
      setHistoryLoaded(true);
      fetch('/api/ai/chat', { cache: 'no-store' })
        .then((res) => res.json())
        .then((data) => {
          setConfigured(Boolean(data.configured));
          setGuest(!data.conversationId && !(data.conversations || []).length);
          if (data.messages?.length) {
            setMessages(data.messages.map((m) => ({ role: m.role, content: m.content })));
            setConversationId(data.conversationId);
          }
        })
        .catch(() => {});
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(timer);
  }, [open, historyLoaded]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending, open]);

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    setError('');
    setInput('');
    setMessages((items) => [...items, { role: 'user', content }]);
    setSending(true);
    try {
      const data = await apiFetch('/api/ai/chat', { method: 'POST', body: { message: content, conversationId: conversationId || undefined } });
      if (data.conversationId) setConversationId(data.conversationId);
      if (data.guest) setGuest(true);
      setMessages((items) => [...items, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      if (err.code === 'AI_NOT_CONFIGURED') setConfigured(false);
      setError(err.message || 'The assistant could not reply. Please try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-[70] inline-flex h-14 items-center gap-2 rounded-full bg-forest px-4 text-white shadow-pop transition hover:bg-forest-800 active:scale-95 sm:pr-5"
        aria-label={open ? 'Close FoodBridge AI assistant' : 'Open FoodBridge AI assistant'}
        aria-expanded={open}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="hidden text-sm font-semibold sm:inline">Ask AI</span>
      </button>

      {open ? (
        <div className="fixed bottom-24 right-4 z-[75] flex h-[min(560px,72vh)] w-[min(390px,calc(100vw-2rem))] animate-pop flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-pop">
          <div className="flex items-center justify-between gap-3 bg-forest px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold">FoodBridge AI Assistant</p>
                <p className="text-[11px] text-mint/90">Answers about donations, pickups and accounts</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 transition hover:bg-white/15" aria-label="Close assistant">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div ref={scrollRef} className="scrollbar-thin flex-1 space-y-3 overflow-y-auto bg-canvas/60 px-4 py-4">
            {!configured ? (
              <div className="rounded-xl border border-[#F6E3B4] bg-[#FDF4DF] p-3.5 text-sm leading-relaxed text-[#7a5200]">
                The AI assistant is not configured on this server. An administrator needs to add <code className="rounded bg-white/70 px-1">OPENROUTER_API_KEY</code> or <code className="rounded bg-white/70 px-1">GEMINI_API_KEY</code>.
                You can still read the FAQ on the home page or send a message on the Contact page.
              </div>
            ) : null}

            {configured && messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-2 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mint text-forest">
                  <Sparkles className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-bold text-ink">How can I help?</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Ask about donating food, requesting donations, pickup codes or your account.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink transition hover:border-emerald/40 hover:text-forest"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {messages.map((m, i) => (
              <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[86%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed',
                    m.role === 'user' ? 'rounded-br-md bg-emerald text-white' : 'rounded-bl-md border border-line bg-white text-ink shadow-soft'
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {sending ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3 shadow-soft" aria-label="Assistant is typing">
                  <span className="h-1.5 w-1.5 animate-pulseSoft rounded-full bg-emerald" />
                  <span className="h-1.5 w-1.5 animate-pulseSoft rounded-full bg-emerald [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-pulseSoft rounded-full bg-emerald [animation-delay:300ms]" />
                </div>
              </div>
            ) : null}

            {error ? <p className="rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3 py-2 text-[13px] text-[#B42E2E]">{error}</p> : null}
          </div>

          {configured ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="border-t border-line bg-white p-3"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  rows={1}
                  maxLength={1000}
                  placeholder="Ask a question…"
                  className="field-input max-h-28 min-h-[44px] flex-1 resize-none py-2.5"
                  aria-label="Message the AI assistant"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="btn h-11 w-11 shrink-0 bg-emerald text-white hover:bg-forest disabled:opacity-50"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 px-1 text-[11px] leading-snug text-muted">
                AI can make mistakes. It never certifies food as safe. {guest ? 'Sign in to keep your chat history.' : ''}
              </p>
            </form>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
