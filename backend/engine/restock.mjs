// Restock formula (PRD 10.8). Decision: order quantity and order-by date.
// target = avg_daily * (lead_time + review) + safety_stock
// safety_stock = z * sigma * sqrt(lead_time)

import { zFor } from './forecast.mjs';

export function safetyStock(sigma, leadTimeDays, serviceLevel = 0.95) {
  return zFor(serviceLevel) * Math.max(0, sigma) * Math.sqrt(Math.max(leadTimeDays, 0));
}

// Round up to a packaging multiple, and never below the minimum order quantity.
export function roundToPack(qty, moq = 1, packSize = 1) {
  if (qty <= 0) return 0;
  const pack = Math.max(1, packSize);
  const rounded = Math.ceil(qty / pack) * pack;
  return Math.max(rounded, Math.max(1, moq));
}

export function restock({
  onHand,
  inbound = 0,
  dailyAvg,
  sigma = 0,
  leadTimeDays = 3,
  reviewDays = 7,
  serviceLevel = 0.95,
  moq = 1,
  packSize = 1,
  horizon = 30,
}) {
  const lt = Math.max(0, leadTimeDays);
  const review = Math.max(0, reviewDays);
  const ss = safetyStock(sigma, lt, serviceLevel);
  const target = dailyAvg * (lt + review) + ss;
  const gap = target - onHand - inbound;
  const reorderQty = roundToPack(gap, moq, packSize);
  const daysOfCover = dailyAvg > 0 ? onHand / Math.max(dailyAvg, 0.01) : horizon;
  const daysUntilOrder = Math.max(0, Math.floor(daysOfCover - lt));
  let status = 'ok';
  if (daysOfCover <= lt) status = 'urgent';
  else if (daysOfCover <= lt + review) status = 'warn';

  return {
    safetyStock: ss,
    targetStock: target,
    reorderQty,
    daysOfCover,
    daysUntilOrder,
    status,
    inputs: {
      onHand,
      inbound,
      dailyAvg,
      leadTimeDays: lt,
      reviewDays: review,
      serviceLevel,
      sigma,
      safetyStock: ss,
      targetStock: target,
      moq,
      packSize,
      horizon,
    },
  };
}
