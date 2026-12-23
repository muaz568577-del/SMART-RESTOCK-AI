import type { Dataset, ForecastSeries, JoinedRow, Product, Recommendation, RiskStatus, StoreKey } from '../types';

export const STORE_META: Record<StoreKey, { labelBn: string; labelEn: string; landing: string; icon: 'store' | 'bag' | 'building' | 'shirt' }> = {
  supershop: { labelBn: 'সুপারশপ', labelEn: 'Supershop', landing: '/supershop', icon: 'store' },
  'online-seller': { labelBn: 'অনলাইন সেলার', labelEn: 'Online seller', landing: '/online-seller', icon: 'bag' },
  'small-store': { labelBn: 'ছোট দোকান', labelEn: 'Small store', landing: '/small-store', icon: 'building' },
  clothing: { labelBn: 'কাপড়ের দোকান', labelEn: 'Clothing', landing: '/clothing', icon: 'shirt' },
};

export const STATUS_ORDER: Record<RiskStatus, number> = { urgent: 0, warn: 1, ok: 2 };

export function rowsOf(dataset: Dataset): JoinedRow[] {
  const products = new Map((dataset.products ?? []).map((p) => [p.id, p]));
  const metrics = dataset.metrics ?? [];
  const forecasts = dataset.forecasts ?? {};
  const out: JoinedRow[] = [];
  for (const rec of dataset.recommendations ?? []) {
    const product = products.get(rec.product_id);
    if (!product) continue;
    out.push({
      product,
      rec,
      metric: metrics.find((m) => m.product_id === rec.product_id) ?? null,
      forecast: forecasts[rec.product_id] ?? null,
    });
  }
  return out;
}

export function historyDates(dataset: Dataset): string[] {
  const start = dataset.history?.start ?? '';
  const end = dataset.history?.end ?? '';
  if (!start || !end) return [];
  const out: string[] = [];
  let cur = start;
  while (cur <= end && out.length < 5000) {
    out.push(cur);
    const d = new Date(cur + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 1);
    cur = d.toISOString().slice(0, 10);
  }
  return out;
}

export function historyFor(dataset: Dataset, productId: string): number[] {
  return dataset.history?.series?.[productId] ?? [];
}

export interface TotalPoint {
  date: string;
  actual?: number;
  forecast?: number;
  lower?: number;
  upper?: number;
}

// Store total: last N actual days, then N forecast days, joined so the line is continuous.
export function totalSeries(dataset: Dataset, days: 7 | 14 | 30): TotalPoint[] {
  const dates = historyDates(dataset);
  const rows = rowsOf(dataset);
  const actualByDate = new Map<string, number>();
  for (const row of rows) {
    const series = historyFor(dataset, row.product.id);
    series.forEach((v, i) => {
      const d = dates[i];
      if (!d) return;
      actualByDate.set(d, (actualByDate.get(d) ?? 0) + v);
    });
  }
  const out: TotalPoint[] = [];
  const tail = dates.slice(-days);
  for (const d of tail) out.push({ date: d, actual: actualByDate.get(d) ?? 0 });
  const recs = dataset.recommendations;
  for (let i = 0; i < days; i += 1) {
    let f = 0;
    let lo = 0;
    let hi = 0;
    for (const rec of recs) {
      f += rec.daily_forecast[i] ?? 0;
      const series = dataset.forecasts[rec.product_id];
      lo += series?.lower[i] ?? (rec.daily_forecast[i] ?? 0) * 0.75;
      hi += series?.upper[i] ?? (rec.daily_forecast[i] ?? 0) * 1.25;
    }
    const d = new Date((tail[tail.length - 1] ?? dataset.meta.history_end) + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + i + 1);
    out.push({ date: d.toISOString().slice(0, 10), forecast: round(f), lower: round(lo), upper: round(hi) });
  }
  if (out.length > days) {
    const joinIdx = days - 1;
    out[joinIdx] = { ...out[joinIdx], forecast: out[joinIdx].actual ?? 0, lower: out[joinIdx].actual ?? 0, upper: out[joinIdx].actual ?? 0 };
  }
  return out;
}

// One product: last 28 actual days + 30 forecast days.
export function productSeries(dataset: Dataset, productId: string): TotalPoint[] {
  const dates = historyDates(dataset);
  const series = historyFor(dataset, productId);
  const fc: ForecastSeries | null = dataset.forecasts[productId] ?? null;
  const rec = dataset.recommendations.find((r) => r.product_id === productId);
  const lastActual = dates.length - 1;
  const out: TotalPoint[] = [];
  const start = Math.max(0, lastActual - 27);
  for (let i = start; i <= lastActual; i += 1) out.push({ date: dates[i], actual: series[i] ?? 0 });
  const yhat = fc?.yhat ?? rec?.daily_forecast ?? [];
  yhat.forEach((v, i) => {
    out.push({
      date: fc?.dates[i] ?? '',
      forecast: round(v),
      lower: round(fc?.lower[i] ?? v * 0.75),
      upper: round(fc?.upper[i] ?? v * 1.25),
    });
  });
  const joinIdx = out.findIndex((p) => p.forecast !== undefined);
  if (joinIdx > 0) {
    out[joinIdx - 1] = { ...out[joinIdx - 1], forecast: out[joinIdx - 1].actual ?? 0, lower: out[joinIdx - 1].actual ?? 0, upper: out[joinIdx - 1].actual ?? 0 };
  }
  return out;
}

export interface Kpis {
  stockValue: number;
  moneyAtRisk: number;
  stuckCash: number;
  urgent: number;
  warn: number;
  ok: number;
  lostMargin: number;
}

export function kpis(dataset: Dataset): Kpis {
  const products = dataset.products ?? [];
  const recs = dataset.recommendations ?? [];
  const stockValue = products.reduce((s, p) => s + p.stock * p.cost, 0);
  return {
    stockValue,
    moneyAtRisk: recs.reduce((s, r) => s + r.lost_sales_exposure, 0),
    stuckCash: recs.reduce((s, r) => s + r.excess_cash, 0),
    urgent: recs.filter((r) => r.status === 'urgent').length,
    warn: recs.filter((r) => r.status === 'warn').length,
    ok: recs.filter((r) => r.status === 'ok').length,
    lostMargin: recs.reduce((s, r) => s + r.lost_margin, 0),
  };
}

export function atRiskProducts(dataset: Dataset, limit = 5): JoinedRow[] {
  return rowsOf(dataset)
    .filter((r) => r.rec.status === 'urgent' || r.rec.status === 'warn')
    .sort((a, b) => STATUS_ORDER[a.rec.status] - STATUS_ORDER[b.rec.status] || b.rec.lost_sales_exposure - a.rec.lost_sales_exposure)
    .slice(0, limit);
}

export function topProducts(dataset: Dataset, limit = 4): JoinedRow[] {
  return rowsOf(dataset)
    .filter((r) => r.rec.stock_class === 'fast' || r.rec.stock_class === 'healthy')
    .sort((a, b) => (a.rec.days_of_cover ?? 0) - (b.rec.days_of_cover ?? 0))
    .slice(0, limit);
}

export function orderListText(dataset: Dataset, lang: 'bn' | 'en'): string {
  const rows = rowsOf(dataset)
    .filter((r) => r.rec.reorder_qty > 0)
    .sort((a, b) => STATUS_ORDER[a.rec.status] - STATUS_ORDER[b.rec.status] || b.rec.lost_sales_exposure - a.rec.lost_sales_exposure);
  const head = lang === 'bn' ? `Smart Restock AI অর্ডার লিস্ট — ${new Date().toLocaleDateString('bn-BD')}` : `Smart Restock AI order list — ${new Date().toLocaleDateString('en-GB')}`;
  const lines = rows.map(
    (r, i) => `${i + 1}. ${lang === 'bn' ? r.product.name_bn : r.product.name} — ${r.rec.reorder_qty} ${lang === 'bn' ? r.product.unit_bn : r.product.unit} (${lang === 'bn' ? 'আজই' : 'today'})`,
  );
  return [head, ...lines].join('\n');
}

// Apply demo-store orders: stock down, today's sales up, status and cover recalculated.
export function applyOrders(dataset: Dataset, orders: Record<string, number>): Dataset {
  if (!orders || !Object.keys(orders).length) return dataset;
  const dates = historyDates(dataset);
  const todayIdx = dates.length - 1;
  const series = { ...(dataset.history?.series ?? {}) };
  const products = (dataset.products ?? []).map((p) => ({ ...p }));
  const recommendations = (dataset.recommendations ?? []).map((r) => ({ ...r }));

  for (const [productId, qty] of Object.entries(orders)) {
    if (!qty) continue;
    const product = products.find((p) => p.id === productId);
    if (!product) continue;
    product.stock = Math.max(0, product.stock - qty);
    const s = [...(series[productId] ?? [])];
    if (s.length) s[todayIdx] = (s[todayIdx] ?? 0) + qty;
    series[productId] = s;

    const rec = recommendations.find((r) => r.product_id === productId);
    if (rec) {
      const avg = (rec.inputs_json?.daily_forecast_avg ?? 0) > 0 ? rec.inputs_json.daily_forecast_avg : 1;
      rec.days_of_cover = round(product.stock / avg);
      const lt = product.lead_time_days ?? 0;
      const review = rec.inputs_json?.reviewDays ?? 7;
      rec.status = rec.days_of_cover <= lt ? 'urgent' : rec.days_of_cover <= lt + review ? 'warn' : 'ok';
      rec.lost_sales_exposure = round(Math.max(0, (rec.inputs_json?.daily_forecast_avg ?? 0) * 14 - product.stock) * product.price);
      rec.inputs_json = { ...(rec.inputs_json ?? {}), onHand: product.stock };
    }
  }

  return {
    ...dataset,
    products,
    recommendations,
    history: { ...dataset.history, series },
  };
}

export function filterRows(rows: JoinedRow[], status: RiskStatus | 'all'): JoinedRow[] {
  return status === 'all' ? rows : rows.filter((r) => r.rec.status === status);
}

export function productById(dataset: Dataset, id: string): Product | undefined {
  return dataset.products.find((p) => p.id === id);
}

export function recommendationFor(dataset: Dataset, id: string): Recommendation | undefined {
  return dataset.recommendations.find((r) => r.product_id === id);
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
