import type { AccessState, DocsSettings, VisibilityMode } from './types';

export const DHAKA_TZ = 'Asia/Dhaka';
export const DHAKA_OFFSET = '+06:00';

function dhakaParts(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get('year'), month: get('month'), day: get('day') };
}

/**
 * Default publishing window: 10 June 00:00 to 14 June 23:59 in Dhaka.
 * It uses the next occurrence so the default stays valid in any year.
 */
export function defaultWindow(now: Date = new Date()): { startAt: string; endAt: string } {
  const { year, month, day } = dhakaParts(now);
  let startYear = year;
  const afterWindow = month > 6 || (month === 6 && day > 14);
  // On 14 June the window is still open until 23:59.
  if (afterWindow) startYear = year + 1;
  const startAt = new Date(`${startYear}-06-10T00:00:00${DHAKA_OFFSET}`).toISOString();
  const endAt = new Date(`${startYear}-06-14T23:59:00${DHAKA_OFFSET}`).toISOString();
  return { startAt, endAt };
}

export function createDefaultSettings(now: Date = new Date()): DocsSettings {
  const { startAt, endAt } = defaultWindow(now);
  return {
    mode: 'scheduled',
    startAt,
    endAt,
    updatedAt: now.toISOString(),
    updatedBy: 'system default',
  };
}

export function normalizeSettings(raw: unknown, now: Date = new Date()): DocsSettings {
  const fallback = createDefaultSettings(now);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<DocsSettings>;
  const mode: VisibilityMode = obj.mode === 'on' || obj.mode === 'off' || obj.mode === 'scheduled' ? obj.mode : fallback.mode;
  const startAt = typeof obj.startAt === 'string' && Number.isFinite(Date.parse(obj.startAt)) ? new Date(obj.startAt).toISOString() : fallback.startAt;
  let endAt = typeof obj.endAt === 'string' && Number.isFinite(Date.parse(obj.endAt)) ? new Date(obj.endAt).toISOString() : fallback.endAt;
  if (Date.parse(endAt) <= Date.parse(startAt)) endAt = new Date(Date.parse(startAt) + 24 * 60 * 60 * 1000).toISOString();
  return {
    mode,
    startAt,
    endAt,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : fallback.updatedAt,
    updatedBy: typeof obj.updatedBy === 'string' ? obj.updatedBy : fallback.updatedBy,
  };
}

export function getAccess(settings: DocsSettings, now: Date = new Date()): AccessState {
  const t = now.getTime();
  if (settings.mode === 'off') return { status: 'off', isOpen: false, settings };
  if (settings.mode === 'on') return { status: 'open', isOpen: true, settings };
  const start = Date.parse(settings.startAt);
  const end = Date.parse(settings.endAt);
  if (t < start) return { status: 'scheduled', isOpen: false, settings };
  if (t > end) return { status: 'expired', isOpen: false, settings };
  return { status: 'open', isOpen: true, settings };
}

/** ISO timestamp -> value for <input type="datetime-local"> in Dhaka time. */
export function toDhakaInput(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const shifted = new Date(ms + 6 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value (Dhaka wall time) -> ISO timestamp. */
export function fromDhakaInput(value: string): string {
  if (!value) return '';
  const withSeconds = value.length === 16 ? `${value}:00` : value;
  const ms = Date.parse(`${withSeconds}${DHAKA_OFFSET}`);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : '';
}

const DATE_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: DHAKA_TZ,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const DATE_ONLY = new Intl.DateTimeFormat('en-GB', {
  timeZone: DHAKA_TZ,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '—';
  return `${DATE_TIME.format(new Date(ms)).replace(',', '')} (Dhaka)`;
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '—';
  return DATE_ONLY.format(new Date(ms));
}

export function formatRelative(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '—';
  const diff = now.getTime() - ms;
  const abs = Math.abs(diff);
  if (abs < 60_000) return 'just now';
  const mins = Math.round(abs / 60_000);
  if (mins < 60) return diff > 0 ? `${mins} min ago` : `in ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return diff > 0 ? `${hours} h ago` : `in ${hours} h`;
  return formatDateShort(iso);
}

export function dhakaDateKey(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function accessLabel(status: AccessState['status']): string {
  switch (status) {
    case 'open':
      return 'Open now';
    case 'scheduled':
      return 'Scheduled';
    case 'expired':
      return 'Window ended';
    default:
      return 'Closed';
  }
}
