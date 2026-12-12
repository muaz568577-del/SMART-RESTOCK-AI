import type { StockClass } from '../types';

// Mirrors backend/engine/stockclass.mjs. If the two differ, the UI lies.
export const STOCK_RULES: Record<Exclude<StockClass, never>, { coverDays?: number; minDaily?: number; lastSaleDays?: number; topShare?: number }> = {
  dead: { lastSaleDays: 60 },
  slow: { coverDays: 60, minDaily: 0.1 },
  fast: { topShare: 0.2 },
  healthy: {},
};

export const STOCK_CLASS_ORDER: StockClass[] = ['fast', 'healthy', 'slow', 'dead'];

export function classRuleText(cls: StockClass, lang: 'bn' | 'en'): string {
  switch (cls) {
    case 'dead':
      return lang === 'bn' ? 'স্টক আছে কিন্তু ৬০+ দিন বিক্রি হয়নি' : 'Stock on hand but no sale in 60+ days';
    case 'slow':
      return lang === 'bn' ? '৬০ দিনের বেশি স্টক, বা দিনে ০.১ ইউনিটের কম বিক্রি' : 'Over 60 days of cover, or under 0.1 units a day';
    case 'fast':
      return lang === 'bn' ? 'শেষ ২৮ দিনের বিক্রয়ে শীর্ষ ২০%' : 'Top 20% by sales in the last 28 days';
    default:
      return lang === 'bn' ? 'বাকি সব পণ্য' : 'Every other product';
  }
}

export const CLASS_ICON: Record<StockClass, string> = {
  fast: '⚡',
  healthy: '✅',
  slow: '🐢',
  dead: '🪦',
};

export const STATUS_ICON = { urgent: '🔴', warn: '🟡', ok: '🟢' } as const;
