import type {
  Dataset,
  FestivalEvent,
  ForecastSeries,
  ModelMetric,
  Product,
  Recommendation,
  RecommendationInputs,
  StoreKey,
} from '../types';
import { FORCE_DEMO, supabase } from './supabase';

export type Source = 'live' | 'demo';
export interface Result<T> {
  data: T;
  source: Source;
}

export const DEMO_FILE: Record<StoreKey, 'supershop' | 'onlineseller' | 'small-business'> = {
  supershop: 'supershop',
  'online-seller': 'onlineseller',
  'small-store': 'small-business',
  clothing: 'small-business',
};

const DEMO_LOADERS: Record<string, () => Promise<{ default: Dataset }>> = {
  supershop: () => import('../../data/demo/supershop.json') as Promise<{ default: Dataset }>,
  onlineseller: () => import('../../data/demo/onlineseller.json') as Promise<{ default: Dataset }>,
  'small-business': () => import('../../data/demo/small-business.json') as Promise<{ default: Dataset }>,
};

export async function loadDemo(storeType: StoreKey): Promise<Dataset> {
  const loader = DEMO_LOADERS[DEMO_FILE[storeType]] ?? DEMO_LOADERS.supershop;
  const mod = await loader();
  return mod.default;
}

type Row = Record<string, unknown>;

const num = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' && v ? v : fallback);
const bool = (v: unknown): boolean => v === true;

function addDays(dateStr: string, delta: number): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function dateList(start: string, end: string): string[] {
  const out: string[] = [];
  let cur = start;
  while (cur <= end && out.length < 5000) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

const DEFAULT_INPUTS: RecommendationInputs = {
  onHand: 0,
  inbound: 0,
  dailyAvg: 1,
  leadTimeDays: 3,
  reviewDays: 7,
  serviceLevel: 0.95,
  sigma: 0,
  safetyStock: 0,
  targetStock: 0,
  moq: 1,
  packSize: 1,
  horizon: 30,
  model: 'live',
  daily_forecast_avg: 1,
  event_multiplier: 1,
  history_days: 90,
  risk_horizon: 14,
  cover_days: 30,
};

function toProduct(row: Row): Product {
  return {
    id: str(row.id),
    sku: str(row.sku),
    name: str(row.name),
    name_bn: str(row.name_bn, str(row.name)),
    category: str(row.category, 'general'),
    category_bn: str(row.category_bn, str(row.category, 'সাধারণ')),
    unit: str(row.unit, 'unit'),
    unit_bn: str(row.unit_bn, 'ইউনিট'),
    price: num(row.price),
    cost: num(row.cost),
    stock: Math.trunc(num(row.stock)),
    lead_time_days: Math.trunc(num(row.lead_time_days, 3)),
    moq: Math.trunc(num(row.moq, 1)) || 1,
    pack_size: Math.trunc(num(row.pack_size, 1)) || 1,
  };
}

function toInputs(raw: unknown): RecommendationInputs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_INPUTS };
  return { ...DEFAULT_INPUTS, ...(raw as Partial<RecommendationInputs>) };
}

function toRec(row: Row): Recommendation {
  const inputs = toInputs(row.inputs_json);
  const daily = Array.isArray(row.daily_forecast) ? (row.daily_forecast as unknown[]).map((v) => num(v)) : [];
  return {
    product_id: str(row.product_id),
    status: (row.status === 'urgent' || row.status === 'warn' ? row.status : 'ok') as Recommendation['status'],
    stock_class: (['fast', 'healthy', 'slow', 'dead'].includes(str(row.stock_class)) ? row.stock_class : 'healthy') as Recommendation['stock_class'],
    days_of_cover: num(row.days_of_cover),
    reorder_qty: Math.trunc(num(row.reorder_qty)),
    reorder_by: str(row.reorder_by),
    lost_sales_exposure: num(row.lost_sales_exposure),
    lost_margin: num(row.lost_margin),
    excess_cash: num(row.excess_cash),
    shortage_units: num(row.shortage_units),
    excess_units: num(row.excess_units),
    last_sale_age: Math.trunc(num(row.last_sale_age)),
    reason_bn: str(row.reason_bn),
    reason_en: str(row.reason_en),
    inputs_json: inputs,
    daily_forecast: daily,
  };
}

function toMetric(row: Row): ModelMetric {
  return {
    product_id: str(row.product_id),
    model: str(row.model, 'live'),
    wape: row.wape === null || row.wape === undefined ? null : num(row.wape),
    bias: row.bias === null || row.bias === undefined ? null : num(row.bias),
    baseline_wape: row.baseline_wape === null || row.baseline_wape === undefined ? null : num(row.baseline_wape),
    n_folds: Math.trunc(num(row.n_folds)),
  };
}

function buildHistory(productIds: string[], sales: Row[]): { start: string; end: string; series: Record<string, number[]> } {
  const byProduct = new Map<string, Map<string, number>>();
  let min = '';
  let max = '';
  for (const row of sales) {
    const pid = str(row.product_id);
    const d = str(row.sold_at).slice(0, 10);
    if (!pid || !d) continue;
    if (!min || d < min) min = d;
    if (!max || d > max) max = d;
    if (!byProduct.has(pid)) byProduct.set(pid, new Map());
    const m = byProduct.get(pid)!;
    m.set(d, (m.get(d) ?? 0) + num(row.qty));
  }
  if (!min || !max) return { start: '', end: '', series: {} };
  const dates = dateList(min, max);
  const series: Record<string, number[]> = {};
  for (const pid of productIds) {
    const m = byProduct.get(pid);
    series[pid] = dates.map((d) => m?.get(d) ?? 0);
  }
  return { start: min, end: max, series };
}

function buildForecasts(fcRows: Row[], recs: Recommendation[]): Record<string, ForecastSeries> {
  const grouped = new Map<string, Row[]>();
  for (const row of fcRows) {
    const pid = str(row.product_id);
    if (!pid) continue;
    if (!grouped.has(pid)) grouped.set(pid, []);
    grouped.get(pid)!.push(row);
  }
  const out: Record<string, ForecastSeries> = {};
  for (const rec of recs) {
    const rows = (grouped.get(rec.product_id) ?? []).slice().sort((a, b) => str(a.date).localeCompare(str(b.date)));
    if (rows.length) {
      out[rec.product_id] = {
        dates: rows.map((r) => str(r.date).slice(0, 10)),
        yhat: rows.map((r) => num(r.yhat)),
        lower: rows.map((r) => num(r.lower)),
        upper: rows.map((r) => num(r.upper)),
      };
    } else if (rec.daily_forecast.length) {
      const start = new Date().toISOString().slice(0, 10);
      out[rec.product_id] = {
        dates: rec.daily_forecast.map((_, i) => addDays(start, i + 1)),
        yhat: rec.daily_forecast,
        lower: rec.daily_forecast.map((v) => Math.max(0, Math.round(v * 0.7))),
        upper: rec.daily_forecast.map((v) => Math.round(v * 1.3)),
      };
    }
  }
  return out;
}

async function liveDataset(storeType: StoreKey): Promise<Dataset> {
  if (!supabase) throw new Error('Supabase is not configured');
  const file = DEMO_FILE[storeType];
  const salesFrom = addDays(new Date().toISOString().slice(0, 10), -730);

  const [productsRes, recsRes, metricsRes, forecastsRes, salesRes, eventsRes] = await Promise.all([
    supabase.from('products').select('*').eq('store_type', file).order('sku'),
    supabase.from('latest_recommendations').select('*'),
    supabase.from('latest_metrics').select('*'),
    supabase.from('latest_forecasts').select('*').order('date'),
    supabase.from('sales').select('product_id, qty, sold_at').gte('sold_at', salesFrom).order('sold_at').limit(20000),
    supabase.from('events').select('*').order('start_date', { ascending: true }),
  ]);

  if (productsRes.error) throw productsRes.error;
  if (recsRes.error) throw recsRes.error;
  if (metricsRes.error) throw metricsRes.error;
  if (forecastsRes.error) throw forecastsRes.error;
  if (salesRes.error) throw salesRes.error;

  const products = ((productsRes.data ?? []) as Row[]).map(toProduct).filter((p) => p.id);
  if (!products.length) throw new Error('No products for this store type');
  const productIds = new Set(products.map((p) => p.id));

  const recs = ((recsRes.data ?? []) as Row[]).map(toRec).filter((r) => productIds.has(r.product_id));
  if (!recs.length) throw new Error('No successful forecast run yet — run supabase/seed.sql, or wait for the worker.');

  const metrics = ((metricsRes.data ?? []) as Row[]).map(toMetric).filter((m) => productIds.has(m.product_id));
  const fcRows = ((forecastsRes.data ?? []) as Row[]).filter((r) => productIds.has(str(r.product_id)));
  const forecasts = buildForecasts(fcRows, recs);

  const sales = ((salesRes.data ?? []) as Row[]).filter((r) => productIds.has(str(r.product_id)));
  const history = buildHistory(products.map((p) => p.id), sales);
  const historyDays = history.start ? dateList(history.start, history.end).length : 0;

  const today = new Date().toISOString().slice(0, 10);
  const events: FestivalEvent[] = ((eventsRes.error ? [] : eventsRes.data ?? []) as Row[]).map((e) => ({
    id: str(e.id),
    name: str(e.name),
    name_bn: str(e.name_bn, str(e.name)),
    start_date: str(e.start_date).slice(0, 10),
    end_date: str(e.end_date).slice(0, 10),
    uplift_pct: e.uplift_pct === null || e.uplift_pct === undefined ? null : num(e.uplift_pct),
    n_observations: Math.trunc(num(e.n_observations)),
    is_upcoming: bool(e.is_upcoming) || str(e.start_date).slice(0, 10) > (history.end || today),
  }));

  const round2 = (arr: number[]) => arr.reduce((s, v) => s + v, 0);
  return {
    run: { id: 'live', store_type: file, status: 'success', model_version: 'live', finished_at: today, notes: [] },
    business: {
      type: file,
      name:
        storeType === 'online-seller'
          ? 'Nusrat Closet'
          : storeType === 'small-store'
            ? 'Karim Store'
            : storeType === 'clothing'
              ? 'Dhaka Fashion'
              : 'Rahim Super Shop',
      name_bn: 'আপনার দোকান',
    },
    products,
    meta: {
      synthetic: false,
      history_start: history.start,
      history_end: history.end,
      history_days: historyDays,
      forecast_start: forecasts[recs[0]?.product_id]?.dates[0] ?? addDays(today, 1),
      generated_by: 'supabase',
    },
    history,
    summary: {
      products: products.length,
      days: historyDays,
      urgent: recs.filter((r) => r.status === 'urgent').length,
      warn: recs.filter((r) => r.status === 'warn').length,
      ok: recs.filter((r) => r.status === 'ok').length,
      lost_sales: round2(recs.map((r) => r.lost_sales_exposure)),
      lost_margin: round2(recs.map((r) => r.lost_margin)),
      excess_cash: round2(recs.map((r) => r.excess_cash)),
    },
    events,
    recommendations: recs,
    metrics,
    forecasts,
  };
}

// One data entry point. If Supabase is missing or fails, the demo data is used
// and the UI shows an honest "Demo" badge.
export async function getDataset(storeType: StoreKey): Promise<Result<Dataset>> {
  if (FORCE_DEMO || !supabase) return { data: await loadDemo(storeType), source: 'demo' };
  try {
    const data = await liveDataset(storeType);
    return { data, source: 'live' };
  } catch (err) {
    console.warn('[api] live data failed, using demo data:', err instanceof Error ? err.message : err);
    return { data: await loadDemo(storeType), source: 'demo' };
  }
}
