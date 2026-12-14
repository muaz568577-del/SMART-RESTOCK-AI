import type { Dataset, ForecastSeries, Product, Recommendation } from '../types';

const num = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);

function safeProduct(p: Product): Product {
  const name = str(p?.name);
  return {
    ...p,
    id: str(p?.id),
    sku: str(p?.sku),
    name,
    name_bn: str(p?.name_bn) || name,
    category: str(p?.category),
    category_bn: str(p?.category_bn) || str(p?.category),
    unit: str(p?.unit) || 'unit',
    unit_bn: str(p?.unit_bn) || str(p?.unit) || 'unit',
    price: num(p?.price),
    cost: num(p?.cost),
    stock: num(p?.stock),
    lead_time_days: num(p?.lead_time_days, 3),
    moq: num(p?.moq, 1) || 1,
    pack_size: num(p?.pack_size, 1) || 1,
  };
}

function safeRecommendation(r: Recommendation): Recommendation {
  return {
    ...r,
    product_id: str(r?.product_id),
    status: r?.status === 'urgent' || r?.status === 'warn' ? r.status : 'ok',
    stock_class: ['fast', 'healthy', 'slow', 'dead'].includes(r?.stock_class) ? r.stock_class : 'healthy',
    days_of_cover: num(r?.days_of_cover),
    reorder_qty: num(r?.reorder_qty),
    reorder_by: str(r?.reorder_by),
    lost_sales_exposure: num(r?.lost_sales_exposure),
    lost_margin: num(r?.lost_margin),
    excess_cash: num(r?.excess_cash),
    shortage_units: num(r?.shortage_units),
    excess_units: num(r?.excess_units),
    last_sale_age: num(r?.last_sale_age),
    reason_bn: str(r?.reason_bn),
    reason_en: str(r?.reason_en),
    inputs_json: { ...(r?.inputs_json ?? {}), daily_forecast_avg: num(r?.inputs_json?.daily_forecast_avg) } as Recommendation['inputs_json'],
    daily_forecast: Array.isArray(r?.daily_forecast) ? r.daily_forecast.map((v) => num(v)) : [],
  };
}

// Every page reads these fields directly. A null column, a half-loaded query or
// an uploaded CSV with a missing column must not reach the UI as undefined.
export function normalizeDataset(input: Dataset | null | undefined): Dataset | null {
  if (!input || typeof input !== 'object') return null;
  const products = Array.isArray(input.products) ? input.products.filter(Boolean).map(safeProduct) : [];
  const recommendations = Array.isArray(input.recommendations) ? input.recommendations.filter(Boolean).map(safeRecommendation) : [];
  const metrics = Array.isArray(input.metrics) ? input.metrics.filter(Boolean) : [];
  const events = Array.isArray(input.events) ? input.events.filter(Boolean) : [];
  const series = input.history?.series && typeof input.history.series === 'object' ? input.history.series : {};
  const forecasts: Record<string, ForecastSeries> = input.forecasts && typeof input.forecasts === 'object' ? input.forecasts : {};
  for (const [id, fc] of Object.entries(forecasts)) {
    if (!fc || !Array.isArray(fc.dates) || !Array.isArray(fc.yhat)) {
      delete forecasts[id];
    }
  }

  const historyDays = num(input.meta?.history_days);
  const total = (key: 'lost_sales_exposure' | 'lost_margin' | 'excess_cash') =>
    recommendations.reduce((sum, r) => sum + num(r[key]), 0);

  return {
    ...input,
    run: {
      id: str(input.run?.id),
      store_type: str(input.run?.store_type),
      status: str(input.run?.status),
      model_version: str(input.run?.model_version),
      finished_at: str(input.run?.finished_at),
      notes: Array.isArray(input.run?.notes) ? input.run.notes : [],
    },
    business: {
      type: str(input.business?.type),
      name: str(input.business?.name),
      name_bn: str(input.business?.name_bn),
    },
    products,
    recommendations,
    metrics,
    forecasts,
    events,
    meta: {
      synthetic: input.meta?.synthetic === true,
      history_start: str(input.meta?.history_start),
      history_end: str(input.meta?.history_end),
      history_days: historyDays,
      forecast_start: str(input.meta?.forecast_start),
      generated_by: str(input.meta?.generated_by),
    },
    history: {
      start: str(input.history?.start),
      end: str(input.history?.end),
      series,
    },
    summary: {
      products: products.length,
      days: historyDays,
      urgent: recommendations.filter((r) => r.status === 'urgent').length,
      warn: recommendations.filter((r) => r.status === 'warn').length,
      ok: recommendations.filter((r) => r.status === 'ok').length,
      lost_sales: total('lost_sales_exposure'),
      lost_margin: total('lost_margin'),
      excess_cash: total('excess_cash'),
    },
  };
}
