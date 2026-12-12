// Small-data forecasting models. Every model has fit(series) -> { fitted, forecast(h) }.
// No external dependencies: the same rules run in the browser demo and the worker.

const PERIOD = 7;

// Same weekday as the last observed week. Strong baseline for retail.
export function seasonalNaive(series, h = 30) {
  const n = series.length;
  const fitted = new Array(n).fill(0);
  for (let i = PERIOD; i < n; i += 1) fitted[i] = series[i - PERIOD];
  const forecast = [];
  for (let i = 0; i < h; i += 1) {
    const idx = n - PERIOD + (i % PERIOD);
    forecast.push(Math.max(0, series[Math.max(0, idx)] ?? 0));
  }
  return { model: 'seasonal_naive', fitted, forecast };
}

// Simple exponential smoothing with a flat forecast.
export function ses(series, h = 30, alpha = 0.35) {
  const n = series.length;
  if (!n) return { model: 'ses', fitted: [], forecast: new Array(h).fill(0) };
  const fitted = new Array(n).fill(0);
  let level = series[0];
  fitted[0] = level;
  for (let i = 1; i < n; i += 1) {
    fitted[i] = level;
    level = alpha * series[i] + (1 - alpha) * level;
  }
  return { model: 'ses', fitted, forecast: new Array(h).fill(Math.max(0, level)) };
}

// Holt-Winters additive (level, trend, weekly season), plus a damped trend.
export function holtWinters(series, h = 30, alpha = 0.3, beta = 0.05, gamma = 0.25, phi = 0.9) {
  const n = series.length;
  if (n < 2 * PERIOD) return seasonalNaive(series, h);
  const season = new Array(PERIOD).fill(0);
  for (let i = 0; i < PERIOD; i += 1) season[i] = series[i] - series.slice(0, PERIOD).reduce((s, v) => s + v, 0) / PERIOD;

  let level = series.slice(0, PERIOD).reduce((s, v) => s + v, 0) / PERIOD;
  let trend = (series.slice(PERIOD, 2 * PERIOD).reduce((s, v) => s + v, 0) - series.slice(0, PERIOD).reduce((s, v) => s + v, 0)) / (PERIOD * PERIOD);

  const fitted = new Array(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    const s = season[i % PERIOD];
    const pred = Math.max(0, level + phi * trend + s);
    fitted[i] = pred;
    const prevLevel = level;
    level = alpha * (series[i] - s) + (1 - alpha) * (level + phi * trend);
    trend = beta * (level - prevLevel) + (1 - beta) * phi * trend;
    season[i % PERIOD] = gamma * (series[i] - level) + (1 - gamma) * s;
  }

  const forecast = [];
  for (let i = 1; i <= h; i += 1) {
    const damped = phi * trend * ((1 - phi ** i) / (1 - phi));
    const s = season[(n + i - 1) % PERIOD];
    forecast.push(Math.max(0, level + damped + s));
  }
  return { model: 'holt_winters', fitted, forecast };
}

export function runModel(name, series, h) {
  if (name === 'holt_winters') return holtWinters(series, h);
  if (name === 'ses') return ses(series, h);
  return seasonalNaive(series, h);
}

export const MODELS = ['seasonal_naive', 'ses', 'holt_winters'];
export { PERIOD };
