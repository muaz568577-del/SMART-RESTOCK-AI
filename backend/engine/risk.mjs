// Money at risk (PRD 10.9). Revenue exposure and stuck cash are different things:
// never add them together.

export function shortageUnits(onHand, forecast, horizon, inbound = 0) {
  const demand = forecast.slice(0, horizon).reduce((s, v) => s + v, 0);
  return Math.max(0, demand - onHand - inbound);
}

export function excessUnits(onHand, forecast, safetyStockValue, coverDays = 30) {
  const need = forecast.slice(0, coverDays).reduce((s, v) => s + v, 0) + safetyStockValue;
  return Math.max(0, onHand - need);
}

export function moneyAtRisk({ onHand, forecast, price, cost, inbound = 0, horizon = 14, coverDays = 30, safetyStockValue = 0 }) {
  const short = shortageUnits(onHand, forecast, horizon, inbound);
  const excess = excessUnits(onHand, forecast, safetyStockValue, coverDays);
  return {
    shortageUnits: short,
    lostSalesExposure: short * price,
    lostMargin: short * (price - cost),
    excessUnits: excess,
    excessCash: excess * cost,
    horizon,
    coverDays,
  };
}
