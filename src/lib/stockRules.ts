import type { StockClass } from '../types';
import { translate } from '../i18n';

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
      return translate('stk.rule.dead', lang);
    case 'slow':
      return translate('stk.rule.slow', lang);
    case 'fast':
      return translate('stk.rule.fast', lang);
    default:
      return translate('stk.rule.healthy', lang);
  }
}
