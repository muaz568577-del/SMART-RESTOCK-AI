// Model selection and 30-day forecast with a prediction band.

import { MODELS, runModel, PERIOD } from './models.mjs';
import { rollingOrigin } from './backtest.mjs';
import { winsorize } from './prep.mjs';
import { addDays } from './dates.mjs';

export const Z_TABLE = [
  { level: 0.9, z: 1.2816 },
  { level: 0.95, z: 1.6449 },
  { level: 0.98, z: 2.0537 },
  { level: 0.99, z: 2.3263 },
];

export function zFor(serviceLevel = 0.95) {
  let best = Z_TABLE[1];
  for (const row of Z_TABLE) {
    if (Math.abs(row.level - serviceLevel) < Math.abs(best.level - serviceLevel)) best = row;
  }
  return best.z;
}

// Evaluate every model, pick the lowest WAPE; fall back to the baseline honestly.
export function selectModel(series) {
  const clean = winsorize(series);
  const results = [];
  for (const model of MODELS) {
    const res = rollingOrigin((train, h) => runModel(model, train, h), clean, { folds: 3, horizon: 7 });
    if (res) results.push({ model, ...res });
  }
  const baseWape = results.find((r) => r.model === 'seasonal_naive')?.wape ?? null;
  const usable = results.filter((r) => r.wape !== null && Number.isFinite(r.wape));
  if (!usable.length) {
    return { chosen: 'seasonal_naive', baseline: 'seasonal_naive', wape: null, bias: null, baseline_wape: null, n_folds: 0 };
  }
  usable.sort((a, b) => a.wape - b.wape);
  const best = usable[0];
  return {
    chosen: best.model,
    baseline: 'seasonal_naive',
    wape: round2(best.wape),
    bias: round2(best.bias),
    baseline_wape: baseWape === null ? null : round2(baseWape),
    n_folds: best.folds,
  };
}

// Holistic forecast: chosen model + expanding band from backtest residual error.
export function buildForecast(series, lastDate, { horizon = 30, model = null, wape = null } = {}) {
  const clean = winsorize(series);
  const chosen = model ?? selectModel(series).chosen;
  const h = Math.max(horizon, PERIOD);
  const { forecast, fitted } = runModel(chosen, clean, h);
  const errs = clean.map((v, i) => v - (fitted[i] ?? v));
  const sigma = Math.sqrt(errs.reduce((s, e) => s + e * e, 0) / Math.max(errs.length, 1)) || 1;
  const dates = forecast.map((_, i) => addDays(lastDate, i + 1));
  const yhat = forecast.map((v) => round2(Math.max(0, v)));
  const lower = yhat.map((v, i) => round2(Math.max(0, v - 1.96 * sigma * Math.sqrt((i % PERIOD + 1) / PERIOD))));
  const upper = yhat.map((v, i) => round2(v + 1.96 * sigma * Math.sqrt((i % PERIOD + 1) / PERIOD)));
  return { model: chosen, dates, yhat, lower, upper, sigma: round2(sigma), wape };
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}
