// Supabase Edge Function: ask-ai
// Reads the model key from the GEMINI_API_KEY secret. Never hard-code a key.
//
// Deploy:  supabase functions deploy ask-ai
// Secret:  supabase secrets set GEMINI_API_KEY=...
//
// Request : { question: string, language: "bn" | "en", context: object }
// Response: { answer, key_numbers: [{label, value}], recommended_action, followups: string[] }

const MODEL = 'gemini-2.5-flash';
const MAX_QUESTION = 500;
const MAX_CONTEXT_CHARS = 24_000;
const RATE_LIMIT = 8;
const RATE_WINDOW_MS = 60_000;
const TIMEOUT_MS = 20_000;

const SYSTEM_PROMPT = [
  "You are DemandIQ's inventory assistant for small shops and online sellers in Bangladesh.",
  'Answer only using the provided data. If the data does not contain the answer, say so clearly.',
  'Never invent numbers. Keep answers short, practical, and in the user\'s selected language.',
  'Use BDT for money. End with one clear recommended action.',
].join(' ');

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const responseSchema = {
  type: 'OBJECT',
  properties: {
    answer: { type: 'STRING' },
    key_numbers: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { label: { type: 'STRING' }, value: { type: 'STRING' } },
        required: ['label', 'value'],
      },
    },
    recommended_action: { type: 'STRING' },
    followups: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['answer', 'recommended_action', 'key_numbers', 'followups'],
};

const hits = new Map<string, number[]>();

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 500) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);
  }
  return false;
}

function text(value: unknown, limit: number): string {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'bad_json' }, 400);
  }

  const question = text(payload.question, MAX_QUESTION + 1);
  if (!question) return json({ error: 'empty_question' }, 400);
  if (question.length > MAX_QUESTION) return json({ error: 'question_too_long' }, 400);

  const language = payload.language === 'en' ? 'en' : 'bn';
  const context = payload.context;
  if (!context || typeof context !== 'object') return json({ error: 'missing_context' }, 400);
  const contextJson = JSON.stringify(context);
  if (contextJson.length > MAX_CONTEXT_CHARS) return json({ error: 'context_too_large' }, 413);

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const auth = req.headers.get('authorization') ?? '';
  const userKey = auth.length > 24 ? `u:${auth.slice(-24)}` : `ip:${ip}`;
  if (rateLimited(userKey)) return json({ error: 'rate_limited' }, 429);

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return json({ error: 'not_configured' }, 503);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const gemini = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text:
                    `SHOP DATA (JSON, all numbers already computed):\n${contextJson}\n\n` +
                    `QUESTION: ${question}\n\n` +
                    `Answer in ${language === 'bn' ? 'Bangla' : 'English'}. ` +
                    'Put every number you mention into key_numbers as a short label and value. ' +
                    'Give exactly one recommended action and two short follow-up questions.',
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 900,
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
      },
    );

    if (!gemini.ok) {
      console.error('[ask-ai] gemini status', gemini.status, (await gemini.text()).slice(0, 300));
      return json({ error: 'ai_busy' }, 502);
    }

    const data = (await gemini.json()) as Record<string, unknown>;
    const candidates = (data.candidates ?? []) as Array<Record<string, unknown>>;
    const content = (candidates[0]?.content ?? {}) as Record<string, unknown>;
    const parts = (content.parts ?? []) as Array<Record<string, unknown>>;
    const rawText = parts.map((p) => text(p.text, 4000)).join('').trim();
    if (!rawText) return json({ error: 'empty_answer' }, 502);

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return json({ answer: rawText, key_numbers: [], recommended_action: '', followups: [] });
    }

    const keyNumbers = Array.isArray(parsed.key_numbers)
      ? (parsed.key_numbers as unknown[])
          .map((item) => (item && typeof item === 'object' ? (item as Record<string, unknown>) : null))
          .filter((item): item is Record<string, unknown> => item !== null)
          .map((item) => ({ label: text(item.label, 40), value: text(item.value, 40) }))
          .filter((item) => item.label && item.value)
          .slice(0, 4)
      : [];

    const followups = Array.isArray(parsed.followups)
      ? (parsed.followups as unknown[]).map((f) => text(f, 120)).filter(Boolean).slice(0, 3)
      : [];

    return json({
      answer: text(parsed.answer, 2000),
      key_numbers: keyNumbers,
      recommended_action: text(parsed.recommended_action, 400),
      followups,
    });
  } catch (err) {
    console.error('[ask-ai] request failed', err instanceof Error ? err.message : err);
    return json({ error: 'ai_busy' }, 504);
  } finally {
    clearTimeout(timer);
  }
});
