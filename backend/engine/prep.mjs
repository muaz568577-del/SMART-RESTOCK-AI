// Aggregate raw sale rows into a dense daily series and compute simple stats.

export function aggregateDaily(rows, dates) {
  const index = new Map(dates.map((d, i) => [d, i]));
  const qty = new Array(dates.length).fill(0);
  const revenue = new Array(dates.length).fill(0);
  for (const row of rows) {
    const i = index.get(row.date);
    if (i === undefined) continue;
    qty[i] += Number(row.qty) || 0;
    revenue[i] += (Number(row.qty) || 0) * (Number(row.price) || 0);
  }
  return { dates, qty, revenue };
}

export function mean(series) {
  if (!series.length) return 0;
  return series.reduce((s, v) => s + v, 0) / series.length;
}

// Winsorize very large spikes so one festival day does not own the model.
export function winsorize(series, k = 3) {
  if (series.length < 7) return [...series];
  const m = mean(series);
  const sd = Math.sqrt(mean(series.map((v) => (v - m) ** 2))) || 1;
  const hi = m + k * sd;
  return series.map((v) => Math.min(v, hi));
}

export function lastNonZeroAge(series) {
  for (let i = series.length - 1; i >= 0; i -= 1) {
    if (series[i] > 0) return series.length - 1 - i;
  }
  return series.length;
}

export function trailingAverage(series, days) {
  if (!series.length) return 0;
  const window = series.slice(-days);
  return mean(window);
}

export function residualSigma(series, fitted) {
  if (!fitted.length) return 0;
  const errs = fitted.map((f, i) => series[i] - f);
  const m = mean(errs);
  return Math.sqrt(mean(errs.map((e) => (e - m) ** 2))) || 0;
}
