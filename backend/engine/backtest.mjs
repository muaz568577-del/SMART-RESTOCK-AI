// Backtesting: rolling origin, WAPE and bias in percent, compared with a baseline.

export function wape(actual, predicted) {
  const denom = actual.reduce((s, v) => s + Math.abs(v), 0);
  if (!denom) return null;
  const num = actual.reduce((s, v, i) => s + Math.abs(v - predicted[i]), 0);
  return (num / denom) * 100;
}

export function bias(actual, predicted) {
  const denom = actual.reduce((s, v) => s + Math.abs(v), 0);
  if (!denom) return null;
  const num = actual.reduce((s, v, i) => s + (actual[i] - predicted[i]), 0);
  return (num / denom) * 100;
}

// Evaluate a model runner over the last `folds` windows of `horizon` days.
export function rollingOrigin(run, series, { folds = 3, horizon = 7 } = {}) {
  const errors = [];
  const n = series.length;
  if (n < horizon * (folds + 1)) return null;
  for (let f = 0; f < folds; f += 1) {
    const cut = n - horizon * (f + 1);
    const train = series.slice(0, cut);
    const actual = series.slice(cut, cut + horizon);
    const { forecast } = run(train, horizon);
    errors.push({ actual, predicted: forecast });
  }
  const actual = errors.flatMap((e) => e.actual);
  const predicted = errors.flatMap((e) => e.predicted);
  return { wape: wape(actual, predicted), bias: bias(actual, predicted), folds, horizon };
}
