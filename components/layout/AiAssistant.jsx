'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  faCircleExclamation,
  faComments,
  faPaperPlane,
  faRobot,
  faRotateLeft,
  faWandMagicSparkles,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { apiFetch } from '@/utils/api';
import { cn } from '@/utils/cn';

const SUGGESTIONS = ['How to donate?', 'Pickup code kya hai?', 'Register kaise karun?', 'Ye web kis liye hai?'];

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
  const lastQuestionRef = useRef('');

  useEffect(() => {
    if (!open) return undefined;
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
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, historyLoaded]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending, open]);

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    lastQuestionRef.current = content;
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
        className={cn(
          'fixed bottom-5 right-5 z-[70] inline-flex h-14 items-center gap-2.5 rounded-full bg-gradient-to-r from-[#075C42] to-[#12865A] px-4 text-white shadow-[0_12px_32px_rgba(7,92,66,0.35)] ring-1 ring-white/40 transition hover:from-[#064A35] hover:to-[#0E7350] active:scale-95 sm:pr-5'
        )}
        aria-label={open ? 'Close FoodBridge AI assistant' : 'Open FoodBridge AI assistant'}
        aria-expanded={open}
        aria-controls="foodbridge-ai-assistant"
      >
        <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
          <Icon icon={open ? faXmark : faComments} className="h-4 w-4" />
          {!open ? <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-forest bg-fresh" aria-hidden="true" /> : null}
        </span>
        <span className="hidden text-sm font-bold sm:inline">Ask AI</span>
      </button>

      {open ? (
        <div
          id="foodbridge-ai-assistant"
          role="dialog"
          aria-label="FoodBridge AI assistant"
          className="fixed inset-x-0 bottom-0 z-[75] flex h-[92dvh] w-full animate-pop flex-col overflow-hidden rounded-t-[28px] border border-[#DCE9DF] bg-white shadow-[0_24px_64px_rgba(7,92,66,0.28)] sm:inset-x-auto sm:bottom-24 sm:right-4 sm:h-[min(600px,calc(100dvh-7.5rem))] sm:w-[min(410px,calc(100vw-2rem))] sm:rounded-[28px]"
        >
          <div className="relative overflow-hidden bg-gradient-to-r from-[#064A35] via-[#075C42] to-[#12865A] px-5 py-4 text-white">
            <div className="pointer-events-none absolute -right-10 -top-14 h-32 w-32 rounded-full bg-[#20A66A]/40 blur-2xl" aria-hidden="true" />
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30">
                  <Icon icon={faRobot} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[15px] font-extrabold leading-tight">FoodBridge AI Assistant</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-50/90">
                    <span className="h-2 w-2 rounded-full bg-[#4ADE80] ring-2 ring-white/30" aria-hidden="true" />
                    Answers about donations, pickups and accounts
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition hover:bg-white/15 active:scale-95"
                aria-label="Close assistant"
              >
                <Icon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div ref={scrollRef} className="scrollbar-thin min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain bg-[#F2F7F3] px-4 py-4">
            {!configured ? (
              <div className="rounded-2xl border border-[#BFE3CF] bg-[#E8F7EF] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#075C42]" role="status">
                Basic mode — I can still answer common questions about donating, pickup codes and registration.
              </div>
            ) : null}

            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-2 py-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-[#E8F7EF] text-[#12865A] shadow-soft">
                  <Icon icon={faWandMagicSparkles} className="h-6 w-6" />
                </span>
                <p className="mt-4 font-display text-base font-extrabold text-ink">How can I help?</p>
                <p className="mt-1 max-w-[260px] text-[13px] leading-relaxed text-muted">
                  Ask about donating food, requesting donations, pickup codes or your account.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      disabled={sending}
                      className="rounded-full border border-[#BFE3CF] bg-white px-3.5 py-2 text-xs font-semibold text-[#075C42] shadow-soft transition hover:border-[#12865A] hover:bg-[#E8F7EF] active:scale-[0.97] disabled:opacity-60"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {messages.map((m, i) => (
              <div key={i} className={cn('flex items-end gap-2', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                {m.role !== 'user' ? (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#075C42] to-[#20A66A] text-white" aria-hidden="true">
                    <Icon icon={faRobot} className="h-3 w-3" />
                  </span>
                ) : null}
                <div
                  className={cn(
                    'max-w-[84%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed',
                    m.role === 'user'
                      ? 'rounded-br-md bg-gradient-to-br from-[#12865A] to-[#075C42] text-white shadow-soft'
                      : 'rounded-bl-md border border-[#DCE9DF] bg-white text-[#14251D] shadow-soft'
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {sending ? (
              <div className="flex items-end gap-2" role="status" aria-label="Assistant is typing">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#075C42] to-[#20A66A] text-white" aria-hidden="true">
                  <Icon icon={faRobot} className="h-3 w-3" />
                </span>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-[#DCE9DF] bg-white px-4 py-3.5 shadow-soft">
                  <span className="h-1.5 w-1.5 animate-pulseSoft rounded-full bg-[#12865A]" />
                  <span className="h-1.5 w-1.5 animate-pulseSoft rounded-full bg-[#20A66A] [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-pulseSoft rounded-full bg-[#075C42] [animation-delay:300ms]" />
                </div>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-2xl border border-[#EFC4BE] bg-[#FBEAE7] px-3.5 py-3 text-[13px] leading-relaxed text-[#B23A2E]" role="alert">
                <p className="flex items-start gap-2">
                  <Icon icon={faCircleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </p>
                {lastQuestionRef.current && configured ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages((items) => items.slice(0, -1));
                      send(lastQuestionRef.current);
                    }}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#B23A2E] shadow-soft transition hover:bg-[#FBEAE7] active:scale-[0.97]"
                  >
                    <Icon icon={faRotateLeft} className="h-3 w-3" />
                    Try again
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="border-t border-[#DCE9DF] bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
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
                  placeholder="Ask any question…"
                  className="field-input max-h-28 min-h-[46px] flex-1 resize-none rounded-2xl py-3"
                  aria-label="Message the AI assistant"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="btn h-[46px] w-[46px] shrink-0 rounded-2xl bg-gradient-to-br from-[#12865A] to-[#075C42] text-white shadow-[0_8px_20px_rgba(7,92,66,0.3)] transition hover:brightness-110 active:scale-95 disabled:opacity-50"
                  aria-label="Send message"
                >
                  <Icon icon={faPaperPlane} className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 px-1 text-[11px] leading-snug text-muted">
                AI can make mistakes. It never certifies food as safe. {guest ? 'Sign in to keep your chat history.' : ''}
              </p>
          </form>
        </div>
      ) : null}
    </>
  );
}
