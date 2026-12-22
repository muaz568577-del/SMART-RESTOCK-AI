import type { FeatureConfig, FeatureStatus } from './types';

export const FEATURE_STATUS_LABEL: Record<FeatureStatus, string> = {
  live: 'Live',
  beta: 'Beta',
  upcoming: 'Upcoming',
  planned: 'Planned',
};

export const FEATURE_GROUP_ORDER = ['Core', 'Onboarding', 'AI', 'Enterprise', 'Data', 'Platform', 'Growth'];

export const METRIC_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'No live metric' },
  { value: 'forecast_coverage', label: 'Forecast coverage (SKUs)' },
  { value: 'avg_wape', label: 'Average WAPE' },
  { value: 'restock_queue', label: 'Products to reorder' },
  { value: 'money_at_risk', label: 'Sales at risk' },
  { value: 'stock_health_mix', label: 'Stock health mix' },
  { value: 'events_tracked', label: 'Events tracked' },
  { value: 'data_quality', label: 'History days' },
  { value: 'lang_pair', label: 'Bilingual messages' },
  { value: 'ask_ai', label: 'Ask AI status' },
  { value: 'store_front', label: 'Demo store orders' },
  { value: 'docs_engine', label: 'Docs store' },
  { value: 'products', label: 'Products analysed' },
];

export const DEFAULT_FEATURES: FeatureConfig[] = [
  {
    id: 'demand-forecast',
    name: '30-day SKU demand forecast',
    description:
      'Backtests three small-data models for every product, picks the lowest WAPE, and shows a prediction band with an honest baseline comparison.',
    group: 'Core',
    status: 'live',
    owner: 'Forecast module',
    metric: 'forecast_coverage',
  },
  {
    id: 'restock-decisions',
    name: 'Restock quantity and order-by date',
    description:
      'Turns the forecast into a clear order quantity and order date using lead time, review period, safety stock, MOQ and pack size.',
    group: 'Core',
    status: 'live',
    owner: 'Restock module',
    metric: 'restock_queue',
  },
  {
    id: 'money-at-risk',
    name: 'Money at Risk report',
    description:
      'Shows lost sales, lost margin and cash stuck in excess stock as separate numbers. It never adds revenue risk and stuck cost together.',
    group: 'Core',
    status: 'live',
    owner: 'Risk module',
    metric: 'money_at_risk',
  },
  {
    id: 'stock-health',
    name: 'Fast, healthy, slow and dead stock classes',
    description:
      'Labels each product with rule-based stock health so slow and dead stock gets a discount or stop-order action.',
    group: 'Core',
    status: 'live',
    owner: 'Stock health module',
    metric: 'stock_health_mix',
  },
  {
    id: 'festival-events',
    name: 'Festival-aware demand (Eid and Pohela Boishakh)',
    description:
      'Uses real festival dates from the events table, measures the demand uplift from past occurrences, and never hard-codes a lunar date.',
    group: 'Data',
    status: 'live',
    owner: 'Events module',
    metric: 'events_tracked',
  },
  {
    id: 'csv-onboarding',
    name: 'CSV upload with row-level validation',
    description:
      'One parser for three shop types. The browser engine returns the first advice without a server, with Bangla and English row errors.',
    group: 'Onboarding',
    status: 'live',
    owner: 'Upload module',
    metric: 'data_quality',
  },
  {
    id: 'bilingual-advisory',
    name: 'Bangla and English “Why?” advisory',
    description:
      'Every recommendation explains itself in both languages from structured numbers. The text is never allowed to invent a value.',
    group: 'AI',
    status: 'live',
    owner: 'Advisory engine',
    metric: 'lang_pair',
  },
  {
    id: 'grounded-ask-ai',
    name: 'Grounded Ask AI',
    description:
      'A language model answers questions from a compact context computed by the engine. When the model is offline, deterministic local answers take over.',
    group: 'AI',
    status: 'beta',
    owner: 'Ask AI function',
    metric: 'ask_ai',
  },
  {
    id: 'demo-store',
    name: 'Live demo store with stock feedback',
    description:
      'A buyer can place a demo order. Stock falls on the dashboard, so the next recommendation reflects the sale.',
    group: 'Core',
    status: 'live',
    owner: 'Store module',
    metric: 'store_front',
  },
  {
    id: 'live-docs',
    name: 'Live docs with admin publishing and schedule',
    description:
      'This page: a pitch deck, technical whitepaper and live system view with draft, publish, versioning, search and export.',
    group: 'Platform',
    status: 'live',
    owner: 'Docs module',
    metric: 'docs_engine',
  },
  {
    id: 'multi-branch',
    name: 'Multi-branch dashboard and central stock view',
    description:
      'One control tower for supershop chains: compare branches, move stock and get a second branch at 20% less than the first.',
    group: 'Enterprise',
    status: 'upcoming',
    owner: 'Enterprise track',
    metric: '',
  },
  {
    id: 'pos-connectors',
    name: 'POS and marketplace connectors',
    description:
      'Scheduled imports from point-of-sale software, spreadsheets and online marketplaces so shops stop uploading files by hand.',
    group: 'Data',
    status: 'upcoming',
    owner: 'Integrations track',
    metric: '',
  },
  {
    id: 'graphrag-assistant',
    name: 'GraphRAG catalog and policy assistant',
    description:
      'Retrieval over product, supplier and credit-policy notes, linked as a graph, to answer multi-step operational questions with citations.',
    group: 'AI',
    status: 'planned',
    owner: 'AI track',
    metric: '',
  },
  {
    id: 'partner-api',
    name: 'Partner API and webhooks',
    description:
      'Read reorder plans and risk reports from partner systems, and push events when a product turns urgent.',
    group: 'Platform',
    status: 'planned',
    owner: 'Platform track',
    metric: '',
  },
  {
    id: 'inventory-finance',
    name: 'Inventory financing insights',
    description:
      'Opt-in, consent-based stock and sales summaries that help shops show lenders how working capital is used.',
    group: 'Growth',
    status: 'planned',
    owner: 'Growth track',
    metric: '',
  },
];

export const DEFAULT_ARCHITECTURE = {
  title: 'UI → API → Services → Data',
  caption: 'Static React UI reads one data entry point. Live Supabase data falls back to seeded demo data, and the docs store uses the same database with row-level security.',
  layers: [
    { id: 'ui', label: '1 · Experience (UI)', detail: 'React 18, TypeScript, Vite 6 · dashboard, upload, store, landing, live /docs', tone: 'teal' as const },
    { id: 'api', label: '2 · API gateway', detail: 'src/lib/api.ts (live with demo fallback) · backend HTTP API · Supabase JS client', tone: 'blue' as const },
    { id: 'services', label: '3 · Decision services', detail: 'Forecast + backtest · restock formula · risk · stock class · bilingual advisory · docs service', tone: 'purple' as const },
    { id: 'ai', label: '4 · AI and docs edge', detail: 'ask-ai Supabase Edge Function · grounded JSON context · deterministic fallback · RLS admin path', tone: 'amber' as const },
    { id: 'db', label: '5 · Data platform', detail: 'Supabase Postgres: products, sales, forecasts, recommendations, events, docs_* · latest-run views · RLS', tone: 'rose' as const },
  ],
};

export const DEFAULT_DATA_FLOW = {
  title: 'Input → Processing → AI → Output → Feedback',
  caption: 'Each step is inspectable. The model output is converted into a decision, and decisions and orders flow back as new data.',
  layers: [
    { id: 'input', label: '1 · Input', detail: 'Daily sales CSV, demo dataset, festival dates, demo-store orders, inbound stock', tone: 'teal' as const },
    { id: 'processing', label: '2 · Processing', detail: 'PapaParse validation · dense daily series · winsorize spikes · 28-day velocity · stock class rules', tone: 'blue' as const },
    { id: 'ai', label: '3 · Models and AI', detail: 'Rolling-origin backtest · seasonal naive, SES, Holt-Winters · lowest WAPE wins · 30-day forecast band', tone: 'purple' as const },
    { id: 'output', label: '4 · Decisions and output', detail: 'Reorder qty + order-by date · lost sales, margin and stuck cash · Bangla/English advisory · exports', tone: 'amber' as const },
    { id: 'feedback', label: '5 · Feedback loop', detail: 'Orders lower stock · new events and sales extend history · next run updates every recommendation', tone: 'rose' as const },
  ],
};
