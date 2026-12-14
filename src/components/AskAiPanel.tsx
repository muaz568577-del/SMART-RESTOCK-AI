import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, ListPlus, Mic, Send, Sparkles, Trash2 } from 'lucide-react';
import type { Dataset, Lang } from '../types';
import { useApp } from '../context/AppContext';
import { buildAiContext, localAnswer, num, sourceLine, suggestedQuestions } from '../lib/aiContext';
import { QUESTION_LIMIT, requestAi } from '../lib/askAi';
import type { AiAnswer, AiContext, AiReorderItem, ChatMessage } from '../lib/aiTypes';

const CHAT_KEY = 'demandiq.ai.chat';
const RESTOCK_KEY = 'demandiq.ai.restock';
const MAX_MESSAGES = 40;

interface SpeechResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface SpeechInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}
type SpeechCtor = new () => SpeechInstance;

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadChat(): ChatMessage[] {
  try {
    const raw = JSON.parse(sessionStorage.getItem(CHAT_KEY) ?? '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return (raw as ChatMessage[]).filter((m) => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'ai')).slice(-MAX_MESSAGES);
  } catch {
    return [];
  }
}

function loadRestock(): AiReorderItem[] {
  try {
    const raw = JSON.parse(sessionStorage.getItem(RESTOCK_KEY) ?? '[]') as unknown;
    return Array.isArray(raw) ? (raw as AiReorderItem[]).filter((i) => i && typeof i.product_id === 'string') : [];
  } catch {
    return [];
  }
}

function exportCsv(items: AiReorderItem[], lang: Lang): void {
  const head = ['product', 'qty', 'unit'];
  const lines = items.map((i) => [lang === 'bn' ? i.name_bn : i.name, i.qty, lang === 'bn' ? i.unit_bn : i.unit]);
  const csv = [head, ...lines].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `demandiq-ai-order-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AskAiPanel({ dataset }: { dataset: Dataset }) {
  const { t, lang } = useApp();
  const context = useMemo<AiContext>(() => buildAiContext(dataset), [dataset]);
  const suggestions = useMemo(() => suggestedQuestions(context, lang), [context, lang]);

  const [messages, setMessages] = useState<ChatMessage[]>(loadChat);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState<{ id: string; full: string; shown: number } | null>(null);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [restock, setRestock] = useState<AiReorderItem[]>(loadRestock);
  const [voiceSupported, setVoiceSupported] = useState(false);

  const listRef = useRef<HTMLDivElement | null>(null);
  const recognition = useRef<SpeechInstance | null>(null);
  const recent = useRef<number[]>([]);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    setVoiceSupported(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-MAX_MESSAGES)));
    } catch {
      /* storage full or blocked: chat still works in memory */
    }
  }, [messages]);

  // Typewriter: reveal the answer a few characters at a time.
  useEffect(() => {
    if (!typing) return;
    if (typing.shown >= typing.full.length) {
      setTyping(null);
      return;
    }
    const id = setTimeout(() => {
      setTyping((prev) => (prev ? { ...prev, shown: Math.min(prev.full.length, prev.shown + 3) } : prev));
    }, 14);
    return () => clearTimeout(id);
  }, [typing]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, typing?.shown]);

  useEffect(() => {
    return () => {
      recognition.current?.stop();
      recognition.current = null;
    };
  }, []);

  const ask = useCallback(
    async (raw: string) => {
      const question = raw.trim();
      if (!question || busy) return;
      if (question.length > QUESTION_LIMIT) {
        setNotice(t('ai.error.long'));
        return;
      }
      const now = Date.now();
      recent.current = recent.current.filter((ts) => now - ts < 60_000);
      if (recent.current.length >= 6) {
        setNotice(t('ai.error.rate'));
        return;
      }
      recent.current.push(now);
      setNotice(null);
      setInput('');
      setTyping(null);
      setMessages((prev) => [...prev, { id: uid(), role: 'user', text: question }]);
      setBusy(true);

      const reply = await requestAi({ question, language: lang, context });
      const base = reply ?? localAnswer(question, context, lang);
      const reorderItems: AiReorderItem[] = context.products
        .filter((p) => p.reorder_qty > 0 && p.status !== 'ok')
        .sort((a, b) => b.lost_sales_bdt - a.lost_sales_bdt)
        .slice(0, 5)
        .map((p) => ({
          product_id: p.id,
          name: p.name,
          name_bn: p.name_bn,
          qty: p.reorder_qty,
          unit: p.unit,
          unit_bn: p.unit_bn,
        }));
      const answer: AiAnswer = {
        answer: base.answer,
        key_numbers: base.key_numbers.slice(0, 4),
        recommended_action: base.recommended_action,
        followups: base.followups.slice(0, 3),
        source: sourceLine(context, lang),
        fallback: reply === null,
        reorder_items: reorderItems,
      };

      setBusy(false);
      const id = uid();
      setMessages((prev) => [...prev, { id, role: 'ai', text: answer.answer, answer }]);
      setTyping({ id, full: answer.answer, shown: 0 });
    },
    [busy, context, lang, t],
  );

  function toggleVoice() {
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) setInput(transcript.slice(0, QUESTION_LIMIT));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognition.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  function clearChat() {
    setMessages([]);
    setTyping(null);
    setNotice(null);
    try {
      sessionStorage.removeItem(CHAT_KEY);
    } catch {
      /* ignore */
    }
  }

  function addToRestock(items: AiReorderItem[]) {
    if (!items.length) return;
    const map = new Map(restock.map((i) => [i.product_id, i]));
    for (const item of items) {
      const found = map.get(item.product_id);
      map.set(item.product_id, found ? { ...found, qty: Math.max(found.qty, item.qty) } : item);
    }
    const next = [...map.values()];
    setRestock(next);
    try {
      sessionStorage.setItem(RESTOCK_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setNotice(t('ai.addedRestock', { n: num(items.length, lang) }));
  }

  const streamingId = typing?.id ?? null;

  return (
    <div className="mt-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-[var(--muted)]">{t('ai.chatHint')}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={clearChat} disabled={!messages.length && !typing}>
          <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
          {t('ai.clear')}
        </button>
      </div>

      <div className="rounded-[14px] border border-white/10 bg-white/[0.03]">
        <div ref={listRef} className="max-h-[400px] min-h-[190px] space-y-3 overflow-y-auto p-3 sm:p-4">
          {messages.length === 0 && !busy ? (
            <div className="flex items-start gap-2 py-6">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/6 text-[var(--accent-2)]" aria-hidden="true">
                <Sparkles size={14} strokeWidth={1.9} />
              </span>
              <p className="max-w-md text-[13px] leading-relaxed text-[var(--muted)]">{t('ai.welcome')}</p>
            </div>
          ) : null}

          {messages.map((m) => {
            const streaming = m.id === streamingId;
            const text = streaming && typing ? typing.full.slice(0, typing.shown) : m.text;
            if (m.role === 'user') {
              return (
                <div key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-[12px] bg-[var(--accent)] px-3 py-2 text-[13px] font-medium leading-relaxed text-[#220f1b]">
                    {text}
                  </p>
                </div>
              );
            }
            const answer = m.answer;
            return (
              <div key={m.id} className="flex items-start gap-2">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/6 text-[var(--accent-2)]" aria-hidden="true">
                  <Sparkles size={14} strokeWidth={1.9} />
                </span>
                <div className="glass-soft min-w-0 flex-1 p-3">
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                    {text}
                    {streaming ? (
                      <span className="ml-0.5 inline-block h-3.5 w-[2px] animate-pulse bg-[var(--accent-2)] align-middle" aria-hidden="true" />
                    ) : null}
                  </p>

                  {answer && !streaming ? (
                    <>
                      {answer.key_numbers.length ? (
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {answer.key_numbers.map((k, i) => (
                            <div key={`${k.label}-${i}`} className="rounded-[10px] border border-white/10 bg-white/[0.05] px-2.5 py-2">
                              <p className="text-[10.5px] uppercase tracking-[0.08em] text-[var(--muted)]">{k.label}</p>
                              <p className="num mt-0.5 text-[13px] font-semibold">{k.value}</p>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {answer.recommended_action ? (
                        <div className="mt-3 rounded-[10px] border border-[rgba(61,214,140,0.28)] border-l-[3px] bg-[rgba(61,214,140,0.08)] px-3 py-2">
                          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#9ff0c8]">{t('ai.actionTitle')}</p>
                          <p className="mt-0.5 text-[12.5px] leading-relaxed">{answer.recommended_action}</p>
                        </div>
                      ) : null}

                      {answer.followups.length ? (
                        <div className="mt-3">
                          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">{t('ai.followups')}</p>
                          <div className="mt-1.5 flex flex-wrap gap-2">
                            {answer.followups.map((f, i) => (
                              <button key={`${f}-${i}`} type="button" className="chip" onClick={() => void ask(f)} disabled={busy}>
                                {f}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {answer.reorder_items.length ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => addToRestock(answer.reorder_items)}>
                            <ListPlus size={14} strokeWidth={2} aria-hidden="true" />
                            {t('ai.addRestock')}
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportCsv(answer.reorder_items, lang)}>
                            <Download size={14} strokeWidth={2} aria-hidden="true" />
                            {t('ai.exportCsv')}
                          </button>
                        </div>
                      ) : null}

                      <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--muted)]">
                        {answer.source}
                        {answer.fallback ? ` · ${t('ai.localBadge')}` : ''}
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}

          {busy ? (
            <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
              <span className="btn-spinner" aria-hidden="true" />
              {t('ai.thinking')}
            </div>
          ) : null}
        </div>

        <div className="border-t border-white/10 p-3 sm:p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">{t('ai.suggested')}</span>
            {suggestions.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => void ask(s)} disabled={busy}>
                {s}
              </button>
            ))}
          </div>

          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
          >
            <input
              className="input min-w-0 flex-1"
              value={input}
              maxLength={QUESTION_LIMIT}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('ai.placeholder')}
              aria-label={t('ai.inputLabel')}
            />
            {voiceSupported ? (
              <button
                type="button"
                className="btn btn-secondary btn-icon"
                onClick={toggleVoice}
                aria-label={t('ai.voice')}
                aria-pressed={listening}
                title={listening ? t('ai.listening') : t('ai.voice')}
              >
                <Mic size={16} strokeWidth={2} aria-hidden="true" className={listening ? 'text-[var(--danger)]' : undefined} />
              </button>
            ) : null}
            <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>
              <Send size={15} strokeWidth={2} aria-hidden="true" />
              {t('ai.send')}
            </button>
          </form>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[var(--muted)]">
            <span>
              {t('ai.restockList')}: {num(restock.length, lang)}
            </span>
            {notice ? (
              <span className="inline-flex items-center gap-1 text-[#9ff0c8]">
                <Check size={12} strokeWidth={2.4} aria-hidden="true" />
                {notice}
              </span>
            ) : null}
            <span className="ml-auto">
              {num(input.length, lang)}/{num(QUESTION_LIMIT, lang)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
