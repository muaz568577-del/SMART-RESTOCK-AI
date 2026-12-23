export type StoreKey = 'supershop' | 'online-seller' | 'small-store' | 'clothing';
export type Lang = 'bn' | 'en';
export type RiskStatus = 'urgent' | 'warn' | 'ok';
export type StockClass = 'fast' | 'healthy' | 'slow' | 'dead';

export interface Product {
  id: string;
  sku: string;
  name: string;
  name_bn: string;
  category: string;
  category_bn: string;
  unit: string;
  unit_bn: string;
  price: number;
  cost: number;
  stock: number;
  lead_time_days: number;
  moq: number;
  pack_size: number;
}

export interface RecommendationInputs {
  onHand: number;
  inbound: number;
  dailyAvg: number;
  leadTimeDays: number;
  reviewDays: number;
  serviceLevel: number;
  sigma: number;
  safetyStock: number;
  targetStock: number;
  moq: number;
  packSize: number;
  horizon: number;
  model: string;
  daily_forecast_avg: number;
  event_multiplier: number;
  history_days: number;
  risk_horizon: number;
  cover_days: number;
}

export interface Recommendation {
  product_id: string;
  status: RiskStatus;
  stock_class: StockClass;
  days_of_cover: number;
  reorder_qty: number;
  reorder_by: string;
  lost_sales_exposure: number;
  lost_margin: number;
  excess_cash: number;
  shortage_units: number;
  excess_units: number;
  last_sale_age: number;
  reason_bn: string;
  reason_en: string;
  inputs_json: RecommendationInputs;
  daily_forecast: number[];
}

export interface ModelMetric {
  product_id: string;
  model: string;
  wape: number | null;
  bias: number | null;
  baseline_wape: number | null;
  n_folds: number;
}

export interface ForecastSeries {
  dates: string[];
  yhat: number[];
  lower: number[];
  upper: number[];
}

export interface FestivalEvent {
  id: string;
  name: string;
  name_bn: string;
  start_date: string;
  end_date: string;
  uplift_pct: number | null;
  n_observations: number;
  is_upcoming?: boolean;
}

export interface Dataset {
  run: { id: string; store_type: string; status: string; model_version: string; finished_at: string; notes: string[] };
  business: { type: string; name: string; name_bn: string };
  products: Product[];
  meta: {
    synthetic: boolean;
    history_start: string;
    history_end: string;
    history_days: number;
    forecast_start: string;
    generated_by: string;
  };
  history: { start: string; end: string; series: Record<string, number[]> };
  summary: {
    products: number;
    days: number;
    urgent: number;
    warn: number;
    ok: number;
    lost_sales: number;
    lost_margin: number;
    excess_cash: number;
  };
  events: FestivalEvent[];
  recommendations: Recommendation[];
  metrics: ModelMetric[];
  forecasts: Record<string, ForecastSeries>;
}

export interface JoinedRow {
  product: Product;
  rec: Recommendation;
  metric: ModelMetric | null;
  forecast: ForecastSeries | null;
}

export interface CartLine {
  productId: string;
  qty: number;
}
