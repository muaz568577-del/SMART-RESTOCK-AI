// Stock class rules. The frontend mirrors these in src/lib/stockRules.ts.

export const STOCK_RULES = {
  dead: { lastSaleDays: 60, label: 'Dead' },
  slow: { coverDays: 60, minDailySales: 0.1, label: 'Slow' },
  fast: { topShare: 0.2, label: 'Fast' },
};

export function classifyProduct({ onHand, dailyAvg, daysOfCover, lastSaleAge }, fastThreshold) {
  if (onHand > 0 && lastSaleAge >= STOCK_RULES.dead.lastSaleDays) return 'dead';
  if (daysOfCover > STOCK_RULES.slow.coverDays || dailyAvg < STOCK_RULES.slow.minDailySales) return 'slow';
  if (dailyAvg > 0 && dailyAvg >= fastThreshold) return 'fast';
  return 'healthy';
}

// Threshold for "Fast": the top 20% of products by recent daily sales.
export function fastThresholdFrom(dailyAverages) {
  const sorted = [...dailyAverages].filter((v) => v > 0).sort((a, b) => b - a);
  if (!sorted.length) return Infinity;
  const cut = Math.max(1, Math.ceil(sorted.length * STOCK_RULES.fast.topShare));
  return sorted[cut - 1];
}
