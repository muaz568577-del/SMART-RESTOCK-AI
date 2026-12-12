// Local engine for uploaded CSV files. Same formulas as backend/engine so the
// screen never needs the worker to give a decision. Used only after a CSV upload.

import type { Dataset, ForecastSeries, Product, Recommendation, RiskStatus, StockClass } from '../types';
import type { UploadRow } from './csv';

const HORIZON = 30;
const RISK_HORIZON = 14;
const COVER_DAYS = 30;
const REVIEW_DAYS = 7;
const Z = 1.6449; // 95% service level

const nf = (n: number) => Math.round(n).toLocaleString('en-IN');
const r2 = (n: number) => Math.round(n * 100) / 100;

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const dateRange = (start: string, end: string) => {
  const out: string[] = [];
  let cur = start;
  while (cur <= end && out.length < 4000) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
};

const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

function wapeOf(actual: number[], predicted: number[]): number | null {
  const denom = actual.reduce((s, v) => s + v, 0);
  if (!denom) return null;
  return (actual.reduce((s, v, i) => s + Math.abs(v - predicted[i]), 0) / denom) * 100;
}

// SES level plus weekday factors from the last 56 days.
function weeklyForecast(series: number[], h: number) {
  const alpha = 0.3;
  let level = mean(series.slice(0, 7)) || mean(series);
  for (let i = 0; i < series.length; i += 1) level = alpha * series[i] + (1 - alpha) * level;

  const factors = new Array(7).fill(1);
  const window = series.slice(-56);
  const overall = mean(window) || 1;
  const buckets: number[][] = Array.from({ length: 7 }, () => []);
  const startWeekday = new Date((series.length ? addDays('2000-01-01', series.length - window.length) : '2000-01-02') + 'T00:00:00Z').getUTCDay();
  window.forEach((v, i) => buckets[(startWeekday + i) % 7].push(v));
  buckets.forEach((b, i) => {
    if (b.length) factors[i] = Math.max(0.4, Math.min(2.2, mean(b) / overall));
  });
  const lastWeekday = new Date('2000-01-01T00:00:00Z').getUTCDay();
  const out: number[] = [];
  for (let i = 0; i < h; i += 1) out.push(Math.max(0, level * factors[(lastWeekday + 1 + i) % 7]));
  return out;
}

function classify(dailyAvg: number, doc: number, lastSaleAge: number, stock: number, fastCut: number): StockClass {
  if (stock > 0 && lastSaleAge >= 60) return 'dead';
  if (doc > 60 || dailyAvg < 0.1) return 'slow';
  if (dailyAvg >= fastCut && dailyAvg > 0) return 'fast';
  return 'healthy';
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const possessive = (word: string, lang: 'bn' | 'en') => (lang === 'bn' ? (/[িীােোৌ]$/.test(word) ? `${word}র` : `${word}ের`) : `${word}'s`);
const bnDigits = (text: string) => text.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);

function advisory(a: {
  name: string;
  status: 'urgent' | 'warn' | 'ok';
  cls: StockClass;
  doc: number;
  qty: number;
  reorderBy: string;
  daysUntil: number;
  lost: number;
  excess: number;
  lastSaleAge: number;
  lang: 'bn' | 'en';
}): string {
  const text = advisoryText(a);
  return a.lang === 'bn' ? bnDigits(text) : text;
}

function advisoryText(a: {
  name: string;
  status: 'urgent' | 'warn' | 'ok';
  cls: StockClass;
  doc: number;
  qty: number;
  reorderBy: string;
  daysUntil: number;
  lost: number;
  excess: number;
  lastSaleAge: number;
  lang: 'bn' | 'en';
}): string {
  const bn = a.lang === 'bn';
  const d = a.doc.toFixed(1);
  const by = a.daysUntil <= 0 ? (bn ? 'আজই' : 'today') : bn ? `${a.reorderBy}-এর মধ্যে` : `by ${a.reorderBy}`;
  if (a.cls === 'dead') return bn
    ? `${a.name} গত ${a.lastSaleAge} দিনে বিক্রি হয়নি। প্রায় ৳ ${nf(a.excess)} আটকে আছে। ছাড়ে বিক্রির চেষ্টা করুন।`
    : `${a.name} did not sell in ${a.lastSaleAge} days. About ৳ ${nf(a.excess)} is stuck. Try a discount.`;
  if (a.cls === 'slow') return bn
    ? `${a.name} ধীরে বিক্রি হচ্ছে, প্রায় ৳ ${nf(a.excess)} আটকে আছে। নতুন অর্ডার বন্ধ রাখুন।`
    : `${a.name} sells slowly and about ৳ ${nf(a.excess)} is stuck. Pause new orders.`;
  if (a.status === 'urgent') return bn
    ? `${a.name} প্রায় ${d} দিনে শেষ হবে। ${by} ${nf(a.qty)} অর্ডার দিন। না দিলে ${RISK_HORIZON} দিনে প্রায় ৳ ${nf(a.lost)} বিক্রি হারাতে পারেন।`
    : `${a.name} runs out in about ${d} days. Order ${nf(a.qty)} ${by}. Waiting may cost about ৳ ${nf(a.lost)} in sales.`;
  if (a.status === 'warn') return bn
    ? `${possessive(a.name, 'bn')} ${d} দিনের স্টক আছে। ${by} ${nf(a.qty)} অর্ডার করলে নিরাপদ থাকবেন।`
    : `${a.name} has ${d} days of stock. Order ${nf(a.qty)} ${by} to stay safe.`;
  return bn
    ? `${possessive(a.name, 'bn')} স্টক ঠিক আছে (${d} দিনের মতো)। এখন অর্ডার দরকার নেই।`
    : `${a.name} stock is fine (about ${d} days). No order needed now.`;
}

export function buildDatasetFromRows(rows: UploadRow[], storeType: Dataset['run']['store_type']): Dataset {
  const dates = dateRange(rows.reduce((m, r) => (r.date < m ? r.date : m), rows[0].date), rows.reduce((m, r) => (r.date > m ? r.date : m), rows[0].date));
  const index = new Map(dates.map((d, i) => [d, i]));
  const grouped = new Map<string, UploadRow[]>();
  for (const row of rows) {
    const list = grouped.get(row.product) ?? [];
    list.push(row);
    grouped.set(row.product, list);
  }

  const products: Product[] = [];
  const seriesMap: Record<string, number[]> = {};
  const meta = new Map<string, { price: number; cost: number; stock: number; category: string }>();

  let i = 0;
  for (const [name, list] of grouped) {
    i += 1;
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const lastPrice = [...sorted].reverse().find((r) => r.price !== undefined)?.price ?? 100;
    const lastCost = [...sorted].reverse().find((r) => r.cost !== undefined)?.cost ?? Math.round(lastPrice * 0.8);
    const lastStock = [...sorted].reverse().find((r) => r.stock !== undefined)?.stock ?? 0;
    const series = new Array(dates.length).fill(0);
    for (const row of sorted) series[index.get(row.date) ?? 0] += row.qty;
    const id = `up-${i}`;
    seriesMap[id] = series;
    meta.set(id, { price: lastPrice, cost: lastCost, stock: lastStock, category: sorted[0].category ?? 'সাধারণ' });
    products.push({
      id,
      sku: `UP-${String(i).padStart(3, '0')}`,
      name,
      name_bn: name,
      category: sorted[0].category ?? 'general',
      category_bn: sorted[0].category ?? 'সাধারণ',
      unit: 'unit',
      unit_bn: 'ইউনিট',
      price: lastPrice,
      cost: lastCost,
      stock: lastStock,
      lead_time_days: 3,
      moq: 1,
      pack_size: 1,
    });
  }

  const dailyAvg = products.map((p) => mean(seriesMap[p.id].slice(-28)));
  const sortedAvg = [...dailyAvg].filter((v) => v > 0).sort((a, b) => b - a);
  const fastCut = sortedAvg.length ? sortedAvg[Math.max(0, Math.ceil(sortedAvg.length * 0.2) - 1)] : Infinity;

  const recommendations: Recommendation[] = [];
  const metrics: Dataset['metrics'] = [];
  const forecasts: Record<string, ForecastSeries> = {};

  products.forEach((p, idx) => {
    const series = seriesMap[p.id];
    const avg = dailyAvg[idx];
    const fc = weeklyForecast(series, HORIZON);
    const last = dates[dates.length - 1];
    const train = series.slice(0, -7);
    const holdout = series.slice(-7);
    const modelFc = weeklyForecast(train, 7);
    const naive = train.slice(-7);
    const modelWape = wapeOf(holdout, modelFc);
    const baseWape = wapeOf(holdout, naive);
    const chosen = baseWape !== null && modelWape !== null && baseWape < modelWape ? 'seasonal_naive' : 'ses_weekly';
    const errs = train.map((v, k) => v - (k ? train[k - 1] : v));
    const sigma = Math.sqrt(mean(errs.map((e) => e * e))) || 1;

    const safety = Z * sigma * Math.sqrt(p.lead_time_days);
    const target = avg * (p.lead_time_days + REVIEW_DAYS) + safety;
    const qty = Math.max(0, Math.ceil(target - p.stock));
    const doc = avg > 0 ? p.stock / Math.max(avg, 0.01) : HORIZON;
    const status: RiskStatus = doc <= p.lead_time_days ? 'urgent' : doc <= p.lead_time_days + REVIEW_DAYS ? 'warn' : 'ok';
    const daysUntil = Math.max(0, Math.floor(doc - p.lead_time_days));
    const reorderByIso = addDays(last, daysUntil);

    const demand14 = fc.slice(0, RISK_HORIZON).reduce((s, v) => s + v, 0);
    const short = Math.max(0, demand14 - p.stock);
    const need30 = fc.slice(0, COVER_DAYS).reduce((s, v) => s + v, 0) + safety;
    const excess = Math.max(0, p.stock - need30);
    let lastSaleAge = series.length;
    for (let k = series.length - 1; k >= 0; k -= 1) {
      if (series[k] > 0) {
        lastSaleAge = series.length - 1 - k;
        break;
      }
    }
    const cls = classify(avg, doc, lastSaleAge, p.stock, fastCut);

    const base = { name: p.name_bn || p.name, status, cls, doc, qty, reorderBy: reorderByIso, daysUntil, lost: short * p.price, excess: excess * p.cost, lastSaleAge };

    recommendations.push({
      product_id: p.id,
      status,
      stock_class: cls,
      days_of_cover: r2(doc),
      reorder_qty: qty,
      reorder_by: addDays(last, daysUntil),
      lost_sales_exposure: r2(short * p.price),
      lost_margin: r2(short * (p.price - p.cost)),
      excess_cash: r2(excess * p.cost),
      shortage_units: r2(short),
      excess_units: r2(excess),
      last_sale_age: lastSaleAge,
      reason_bn: advisory({ ...base, lang: 'bn' }),
      reason_en: advisory({ ...base, lang: 'en' }),
      inputs_json: {
        onHand: p.stock,
        inbound: 0,
        dailyAvg: r2(avg),
        leadTimeDays: p.lead_time_days,
        reviewDays: REVIEW_DAYS,
        serviceLevel: 0.95,
        sigma: r2(sigma),
        safetyStock: r2(safety),
        targetStock: r2(target),
        moq: 1,
        packSize: 1,
        horizon: HORIZON,
        model: chosen,
        daily_forecast_avg: r2(avg),
        event_multiplier: 1,
        history_days: dates.length,
        risk_horizon: RISK_HORIZON,
        cover_days: COVER_DAYS,
      },
      daily_forecast: fc.map(r2),
    });

    metrics.push({ product_id: p.id, model: chosen, wape: modelWape === null ? null : r2(modelWape), bias: null, baseline_wape: baseWape === null ? null : r2(baseWape), n_folds: 1 });

    forecasts[p.id] = {
      dates: fc.map((_, k) => addDays(last, k + 1)),
      yhat: fc.map(r2),
      lower: fc.map((v) => r2(Math.max(0, v * 0.72))),
      upper: fc.map((v) => r2(v * 1.28)),
    };
  });

  const lost = recommendations.reduce((s, r) => s + r.lost_sales_exposure, 0);
  return {
    run: { id: `upload-${Date.now()}`, store_type: storeType, status: 'success', model_version: 'local-v1', finished_at: dates[dates.length - 1], notes: [] },
    business: { type: storeType, name: 'Your shop', name_bn: 'আপনার দোকান' },
    products,
    meta: {
      synthetic: false,
      history_start: dates[0],
      history_end: dates[dates.length - 1],
      history_days: dates.length,
      forecast_start: addDays(dates[dates.length - 1], 1),
      generated_by: 'browser local engine',
    },
    history: { start: dates[0], end: dates[dates.length - 1], series: seriesMap },
    summary: {
      products: products.length,
      days: dates.length,
      urgent: recommendations.filter((r) => r.status === 'urgent').length,
      warn: recommendations.filter((r) => r.status === 'warn').length,
      ok: recommendations.filter((r) => r.status === 'ok').length,
      lost_sales: r2(lost),
      lost_margin: r2(recommendations.reduce((s, r) => s + r.lost_margin, 0)),
      excess_cash: r2(recommendations.reduce((s, r) => s + r.excess_cash, 0)),
    },
    events: [],
    recommendations,
    metrics,
    forecasts,
  };
}
