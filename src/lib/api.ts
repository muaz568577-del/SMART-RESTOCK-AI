import type { Dataset, FestivalEvent, ModelMetric, Product, Recommendation, StoreKey } from '../types';
import { FORCE_DEMO, supabase } from './supabase';

export type Source = 'live' | 'demo';
export interface Result<T> {
  data: T;
  source: Source;
}

export const DEMO_FILE: Record<StoreKey, 'supershop' | 'onlineseller' | 'small-business'> = {
  supershop: 'supershop',
  'online-seller': 'onlineseller',
  'small-business': 'small-business',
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

async function liveDataset(storeType: StoreKey): Promise<Dataset> {
  if (!supabase) throw new Error('Supabase is not configured');
  const file = DEMO_FILE[storeType];

  const [productsRes, recsRes, metricsRes, eventsRes] = await Promise.all([
    supabase.from('products').select('*').eq('store_type', file),
    supabase.from('latest_recommendations').select('*'),
    supabase.from('latest_metrics').select('*'),
    supabase.from('events').select('*').order('start_date', { ascending: true }),
  ]);

  if (productsRes.error) throw productsRes.error;
  if (recsRes.error) throw recsRes.error;
  if (metricsRes.error) throw metricsRes.error;

  const products = (productsRes.data ?? []) as Record<string, unknown>[];
  if (!products.length) throw new Error('No products for this store type');

  const map = <T,>(rows: unknown[] | null): T[] => (rows ?? []) as T[];
  const productIds = new Set(products.map((p) => String(p.id)));
  const recs = map<Recommendation>(recsRes.data).filter((r) => productIds.has(r.product_id));

  const forecasts: Dataset['forecasts'] = {};
  for (const rec of recs) {
    const yhat = rec.daily_forecast ?? [];
    const start = new Date();
    forecasts[rec.product_id] = {
      dates: yhat.map((_, i) => new Date(start.getTime() + (i + 1) * 86400000).toISOString().slice(0, 10)),
      yhat,
      lower: yhat.map((v) => Math.max(0, Math.round(v * 0.7))),
      upper: yhat.map((v) => Math.round(v * 1.3)),
    };
  }

  const events = map<Record<string, unknown>>(eventsRes.error ? [] : eventsRes.data).map(
    (e) => ({ ...e, uplift_pct: (e.uplift_pct as number | null) ?? null, n_observations: (e.n_observations as number) ?? 0 }) as unknown as FestivalEvent,
  );

  const metrics = map<ModelMetric>(metricsRes.data).filter((m) => productIds.has(m.product_id));
  const lost = recs.reduce((s, r) => s + (r.lost_sales_exposure ?? 0), 0);

  return {
    run: { id: 'live', store_type: file, status: 'success', model_version: 'live', finished_at: new Date().toISOString().slice(0, 10), notes: [] },
    business: { type: file, name: storeType === 'online-seller' ? 'Nusrat Closet' : storeType === 'small-business' ? 'Karim Store' : 'Rahim Super Shop', name_bn: 'আপনার দোকান' },
    products: products as unknown as Product[],
    meta: {
      synthetic: false,
      history_start: new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10),
      history_end: new Date().toISOString().slice(0, 10),
      history_days: 90,
      forecast_start: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      generated_by: 'supabase',
    },
    history: { start: '', end: '', series: {} },
    summary: {
      products: products.length,
      days: 90,
      urgent: recs.filter((r) => r.status === 'urgent').length,
      warn: recs.filter((r) => r.status === 'warn').length,
      ok: recs.filter((r) => r.status === 'ok').length,
      lost_sales: lost,
      lost_margin: recs.reduce((s, r) => s + (r.lost_margin ?? 0), 0),
      excess_cash: recs.reduce((s, r) => s + (r.excess_cash ?? 0), 0),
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
