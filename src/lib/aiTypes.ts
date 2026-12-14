export interface AiKeyNumber {
  label: string;
  value: string;
}

export interface AiReorderItem {
  product_id: string;
  name: string;
  name_bn: string;
  qty: number;
  unit: string;
  unit_bn: string;
}

export interface AiProductLine {
  id: string;
  name: string;
  name_bn: string;
  category: string;
  unit: string;
  unit_bn: string;
  qty_last_30d: number;
  avg_daily_sales: number;
  stock: number;
  days_of_stock: number | null;
  price: number;
  cost: number;
  margin_pct: number;
  forecast_next_7d: number;
  forecast_next_14d: number;
  stockout_in_days: number | null;
  reorder_qty: number;
  status: string;
  lost_sales_bdt: number;
  excess_cash_bdt: number;
}

export interface AiContext {
  store_type: string;
  store_name: string;
  currency: 'BDT';
  today: string;
  history_days: number;
  product_count: number;
  totals: {
    stock_value_bdt: number;
    money_at_risk_bdt: number;
    stuck_cash_bdt: number;
    urgent: number;
    warn: number;
    ok: number;
  };
  products: AiProductLine[];
  upcoming_events: { name: string; in_days: number; uplift_pct: number | null }[];
}

export interface AiReply {
  answer: string;
  key_numbers: AiKeyNumber[];
  recommended_action: string;
  followups: string[];
}

export interface AiAnswer extends AiReply {
  source: string;
  fallback: boolean;
  reorder_items: AiReorderItem[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  answer?: AiAnswer;
  error?: boolean;
}
