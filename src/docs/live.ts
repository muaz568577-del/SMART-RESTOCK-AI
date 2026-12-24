import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useStoreData } from '../lib/hooks';
import { detectBackend, getPublicStats } from './persistence';
import type { DocsBackend, DocsContent, LiveSnapshot } from './types';

const intFmt = new Intl.NumberFormat('en-US');
const takaFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatTaka(value: number): string {
  return `৳${takaFmt.format(Math.round(value))}`;
}

export function formatInt(value: number): string {
  return intFmt.format(Math.round(value));
}

function average(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

/**
 * Reads the current workspace dataset and docs counters into one honest snapshot.
 * It never invents values: when the dataset is not ready it returns null.
 */
export function useLiveSnapshot(content: DocsContent): { snapshot: LiveSnapshot | null; loading: boolean } {
  const { dataset, source, isLoading } = useStoreData();
  const { orders, cartCount } = useApp();
  const [stats, setStats] = useState({ views: 0, sessions: 0, exports: 0 });
  const [docsBackend, setDocsBackend] = useState<DocsBackend>('local');

  useEffect(() => {
    let alive = true;
    Promise.all([getPublicStats(), detectBackend()])
      .then(([s, b]) => {
        if (!alive) return;
        setStats(s);
        setDocsBackend(b);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const snapshot = useMemo<LiveSnapshot | null>(() => {
    if (!dataset) return null;
    const summary = dataset.summary;
    const recs = dataset.recommendations;
    const wapes = dataset.metrics.map((m) => m.wape).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const baseWapes = dataset.metrics
      .map((m) => m.baseline_wape)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const wape = average(wapes);
    const baselineWape = average(baseWapes);
    const forecastCoverage = recs.filter((r) => r.daily_forecast.length > 0).length;
    const reorderNow = recs.filter((r) => r.reorder_qty > 0).length;
    const events = dataset.events.length;
    const upcomingEvents = dataset.events.filter((e) => e.is_upcoming).length;
    const bilingual = recs.filter((r) => r.reason_bn && r.reason_en).length;
    const ordersRecorded = Object.values(orders ?? {}).reduce((s, v) => s + v, 0);
    const featuresLive = content.features.filter((f) => f.status === 'live').length;
    const latest = content.changelog[0]?.version || content.meta.version;
    const dataAsOf = dataset.meta.history_end || dataset.history.end || '';
    const historyDays = dataset.meta.history_days || summary.days || 0;

    const metric: Record<string, string> = {
      forecast_coverage: `${forecastCoverage} / ${dataset.products.length} SKUs`,
      avg_wape: wape === null ? 'n/a' : `${wape.toFixed(1)}%`,
      restock_queue: `${reorderNow} products`,
      money_at_risk: formatTaka(summary.lost_sales),
      stock_health_mix: `${summary.urgent} urgent · ${summary.warn} warn · ${summary.ok} ok`,
      events_tracked: `${events} events · ${upcomingEvents} upcoming`,
      data_quality: `${historyDays} days`,
      lang_pair: `${bilingual} pairs`,
      ask_ai: 'Grounded · offline fallback',
      store_front: `${ordersRecorded} order units`,
      docs_engine: docsBackend === 'cloud' ? 'Supabase cloud' : 'Browser-local preview',
      products: `${dataset.products.length} products`,
    };

    return {
      generatedAt: new Date().toISOString(),
      source: source === 'live' ? 'live' : 'empty',
      dataAsOf,
      storeType: dataset.business.type,
      businessName: dataset.business.name,
      products: dataset.products.length,
      historyDays,
      historyStart: dataset.meta.history_start || dataset.history.start || '',
      urgent: summary.urgent,
      warn: summary.warn,
      ok: summary.ok,
      reorderNow,
      moneyAtRisk: summary.lost_sales,
      stuckCash: summary.excess_cash,
      lostMargin: summary.lost_margin,
      stockValue: 0,
      wape,
      baselineWape,
      forecastCoverage,
      events,
      upcomingEvents,
      ordersRecorded,
      cartItems: cartCount ?? 0,
      langPair: bilingual,
      dataQuality: historyDays,
      docsSessions: stats.sessions,
      docsViews: stats.views,
      docsExports: stats.exports,
      apiOnline: source === 'live' ? true : null,
      docsBackend,
      featuresLive,
      featuresTotal: content.features.length,
      changelogLatest: latest,
      metric,
    };
  }, [dataset, source, orders, cartCount, stats, docsBackend, content]);

  return { snapshot, loading: isLoading && !snapshot };
}
