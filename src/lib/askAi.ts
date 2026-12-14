import { supabaseAnonKey, supabaseUrl } from './supabase';
import type { AiContext, AiKeyNumber, AiReply } from './aiTypes';
import type { Lang } from '../types';

const TIMEOUT_MS = 20_000;
const MAX_QUESTION = 500;

export interface AskAiInput {
  question: string;
  language: Lang;
  context: AiContext;
}

// Calls the "ask-ai" Supabase Edge Function. The model key lives only in the
// function's secrets, never in this bundle.
export async function requestAi({ question, language, context }: AskAiInput): Promise<AiReply | null> {
  const clean = question.trim().slice(0, MAX_QUESTION);
  if (!clean || !supabaseUrl || !supabaseAnonKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/ask-ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseAnonKey}`,
        apikey: supabaseAnonKey,
      },
      body: JSON.stringify({ question: clean, language, context }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as unknown;
    return normalizeReply(raw);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeReply(raw: unknown): AiReply | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const answer = typeof obj.answer === 'string' ? obj.answer.trim() : '';
  if (!answer) return null;
  const keyNumbers: AiKeyNumber[] = Array.isArray(obj.key_numbers)
    ? (obj.key_numbers as unknown[])
        .map((item) => (item && typeof item === 'object' ? (item as Record<string, unknown>) : null))
        .filter((item): item is Record<string, unknown> => item !== null)
        .map((item) => ({
          label: typeof item.label === 'string' ? item.label : '',
          value: typeof item.value === 'string' ? item.value : String(item.value ?? ''),
        }))
        .filter((item) => item.label && item.value)
        .slice(0, 4)
    : [];
  const followups = Array.isArray(obj.followups)
    ? (obj.followups as unknown[]).filter((f): f is string => typeof f === 'string' && f.trim().length > 0).slice(0, 3)
    : [];
  return {
    answer: answer.slice(0, 2000),
    key_numbers: keyNumbers,
    recommended_action: typeof obj.recommended_action === 'string' ? obj.recommended_action.trim().slice(0, 500) : '',
    followups,
  };
}

export const QUESTION_LIMIT = MAX_QUESTION;
