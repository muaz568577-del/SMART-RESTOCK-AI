import type { AnalyticsEvent, AnalyticsSummary, DocsBackend } from './types';
import { dhakaDateKey } from './time';

const SESSION_KEY = 'demandiq.docs.session';

/** One anonymous session id per browser tab, used to count distinct readers. */
export function getDocsSessionId(): string {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) return saved;
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return 'anonymous';
  }
}

export function summarizeEvents(events: AnalyticsEvent[], backend: DocsBackend): AnalyticsSummary {
  const sorted = events
    .slice()
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const sectionCounts = new Map<string, number>();
  for (const e of events) {
    if (e.event === 'section_view' && e.sectionId) {
      sectionCounts.set(e.sectionId, (sectionCounts.get(e.sectionId) ?? 0) + 1);
    }
  }
  const days = new Map<string, number>();
  const now = Date.now();
  for (let i = 13; i >= 0; i--) {
    days.set(dhakaDateKey(new Date(now - i * 86_400_000).toISOString()), 0);
  }
  for (const e of events) {
    if (e.event !== 'page_view') continue;
    const key = dhakaDateKey(e.createdAt);
    if (days.has(key)) days.set(key, (days.get(key) ?? 0) + 1);
  }
  return {
    views: events.filter((e) => e.event === 'page_view').length,
    sessions: new Set(events.map((e) => e.sessionId)).size,
    exports: events.filter((e) => e.event === 'export_md' || e.event === 'export_pdf').length,
    shares: events.filter((e) => e.event === 'share').length,
    sections: Array.from(sectionCounts.entries())
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count),
    days: Array.from(days.entries()).map(([date, count]) => ({ date, count })),
    recent: sorted.slice(0, 25),
    backend,
  };
}

export function emptyAnalytics(backend: DocsBackend): AnalyticsSummary {
  return summarizeEvents([], backend);
}
