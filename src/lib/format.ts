import type { Lang } from '../types';
import { translate } from '../i18n';

// Bangladesh grouping: 1,20,000 (lakh style).
export function taka(n: number | null | undefined, lang: Lang = 'bn'): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const rounded = Math.round(n);
  const grouped = rounded.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-IN', { maximumFractionDigits: 0 });
  return `৳ ${grouped}`;
}

export function compactTaka(n: number, lang: Lang = 'bn'): string {
  if (!Number.isFinite(n)) return '—';
  const num = (v: number) => (lang === 'bn' ? toBnDigits(v.toFixed(1)) : v.toFixed(1));
  if (n >= 10000000) return lang === 'bn' ? `৳ ${num(n / 10000000)} কোটি` : `৳ ${num(n / 10000000)} crore`;
  if (n >= 100000) return lang === 'bn' ? `৳ ${num(n / 100000)} লাখ` : `৳ ${num(n / 100000)} lakh`;
  return taka(n, lang);
}

export function number(n: number | null | undefined, lang: Lang = 'bn', digits = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-IN', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

const MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

export function formatDate(iso: string, lang: Lang = 'bn', withYear = false): string {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getUTCDate();
  const month = (lang === 'bn' ? MONTHS_BN : MONTHS_EN)[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  const base = lang === 'bn' ? `${toBnDigits(String(day))} ${month}` : `${day} ${month}`;
  return withYear ? (lang === 'bn' ? `${base}, ${toBnDigits(String(year))}` : `${base}, ${year}`) : base;
}

export function formatShortDate(iso: string, lang: Lang = 'bn'): string {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00Z');
  const day = String(d.getUTCDate());
  const month = (lang === 'bn' ? MONTHS_BN : MONTHS_EN)[d.getUTCMonth()].slice(0, 3);
  return lang === 'bn' ? `${toBnDigits(day)} ${month}` : `${day} ${month}`;
}

export function days(n: number, lang: Lang = 'bn'): string {
  if (!Number.isFinite(n)) return '—';
  if (n >= 999) return lang === 'bn' ? '৯৯৯+ দিন' : '999+ days';
  const v = n < 10 ? n.toFixed(1) : Math.round(n).toString();
  return lang === 'bn' ? `${toBnDigits(v)} দিন` : `${v} days`;
}

// No sales in the history means there is no daily average, so cover is unknown.
export function coverDays(daysLeft: number, dailyAvg: number, lang: Lang = 'bn'): string {
  if (!Number.isFinite(dailyAvg) || dailyAvg <= 0) return translate('common.notEnough', lang);
  return days(daysLeft, lang);
}

export function percent(n: number | null | undefined, lang: Lang = 'bn', digits = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : '';
  const v = `${sign}${n.toFixed(digits)}%`;
  return lang === 'bn' ? toBnDigits(v) : v;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}
