// Event uplift: compare demand in the 14 days before a festival with a clean
// baseline. Eid moves every year (lunar calendar), so dates come from the events
// table, never from a fixed month and day.

import { addDays } from './dates.mjs';

export const DEFAULT_EVENTS = [
  { id: 'eid-2025-03', name: 'Eid al-Fitr 2025', name_bn: 'ঈদুল ফিতর ২০২৫', start_date: '2025-03-31', end_date: '2025-04-02' },
  { id: 'boishakh-2025', name: 'Pohela Boishakh 2025', name_bn: 'পহেলা বৈশাখ ২০২৫', start_date: '2025-04-14', end_date: '2025-04-14' },
  { id: 'eid-2026-03', name: 'Eid al-Fitr 2026', name_bn: 'ঈদুল ফিতর ২০২৬', start_date: '2026-03-20', end_date: '2026-03-22' },
  { id: 'boishakh-2026', name: 'Pohela Boishakh 2026', name_bn: 'পহেলা বৈশাখ ২০২৬', start_date: '2026-04-14', end_date: '2026-04-14' },
  { id: 'eid-2027-03', name: 'Eid al-Fitr 2027', name_bn: 'ঈদুল ফিতর ২০২৭', start_date: '2027-03-10', end_date: '2027-03-12' },
];

export const LEAD_DAYS = 14;

export function upliftWindow(event, leadDays = LEAD_DAYS) {
  return { start: addDays(event.start_date, -leadDays), end: addDays(event.start_date, -1) };
}

// Dates within [start - leadDays, end] of any known event are "contaminated":
// they belong to a festival ramp and must not be used as a baseline.
export function contaminatedDates(events, leadDays = LEAD_DAYS) {
  const set = new Set();
  for (const ev of events) {
    for (let i = -leadDays; i <= 2; i += 1) set.add(addDays(ev.start_date, i));
  }
  return set;
}

export function measureUplift(series, dates, event, { leadDays = LEAD_DAYS, baselineDays = 42, skip } = {}) {
  const win = upliftWindow(event, leadDays);
  const idx = new Map(dates.map((d, i) => [d, i]));
  const startIdx = idx.get(win.start);
  const endIdx = idx.get(win.end);
  if (startIdx === undefined || endIdx === undefined) return null;

  const windowVals = series.slice(startIdx, endIdx + 1);
  const baseEnd = startIdx - 1;
  const baseStart = baseEnd - baselineDays + 1;
  if (baseStart < 0) return null;

  const baseVals = [];
  for (let i = baseStart; i <= baseEnd; i += 1) {
    if (skip && skip.has(dates[i])) continue;
    baseVals.push(series[i]);
  }
  if (baseVals.length < 14) return null;

  const wMean = windowVals.reduce((s, v) => s + v, 0) / Math.max(windowVals.length, 1);
  const bMean = baseVals.reduce((s, v) => s + v, 0) / Math.max(baseVals.length, 1);
  if (bMean <= 0.2) return null;
  return { uplift: ((wMean - bMean) / bMean) * 100, windowMean: wMean, baselineMean: bMean, days: windowVals.length };
}

// Average uplift over every past occurrence of one festival family.
export function estimateEventUplift(series, dates, events, nameKey, leadDays = LEAD_DAYS) {
  const skip = contaminatedDates(events, leadDays);
  const lastDate = dates[dates.length - 1];
  const obs = [];
  for (const ev of events) {
    if (!ev.name.toLowerCase().includes(nameKey)) continue;
    if (ev.end_date > lastDate) continue;
    const m = measureUplift(series, dates, ev, { leadDays, skip });
    if (m) obs.push(m.uplift);
  }
  if (!obs.length) return { uplift_pct: null, n_observations: 0 };
  const avg = obs.reduce((s, v) => s + v, 0) / obs.length;
  return { uplift_pct: Math.round(avg * 10) / 10, n_observations: obs.length };
}

export function festivalKey(name) {
  const n = name.toLowerCase();
  if (n.includes('eid')) return 'eid';
  if (n.includes('boishakh')) return 'boishakh';
  return n;
}
