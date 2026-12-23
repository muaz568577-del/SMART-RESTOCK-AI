import type { StoreKey } from '../types';

export type ShopIcon = 'store' | 'bag' | 'building' | 'shirt';

export interface ShopSettings {
  lead_time_days: number;
  review_days: number;
  service_level: number;
  cover_days: number;
  horizon_days: number;
}

export interface ShopTypeConfig {
  key: StoreKey;
  labelEn: string;
  labelBn: string;
  landing: string;
  icon: ShopIcon;
  categories: string[];
  settings: ShopSettings;
}

export const SHOP_TYPE_KEYS: StoreKey[] = ['supershop', 'online-seller', 'small-store', 'clothing'];

export const DEFAULT_SETTINGS: ShopSettings = {
  lead_time_days: 3,
  review_days: 7,
  service_level: 0.95,
  cover_days: 30,
  horizon_days: 30,
};

export const SHOP_TYPES: Record<StoreKey, ShopTypeConfig> = {
  supershop: {
    key: 'supershop',
    labelEn: 'Supershop',
    labelBn: 'সুপারশপ',
    landing: '/supershop',
    icon: 'store',
    categories: ['Rice & Grain', 'Oil & Ghee', 'Dairy & Eggs', 'Snacks', 'Beverages', 'Spices', 'Household', 'Personal Care'],
    settings: { ...DEFAULT_SETTINGS },
  },
  'online-seller': {
    key: 'online-seller',
    labelEn: 'Online seller',
    labelBn: 'অনলাইন সেলার',
    landing: '/online-seller',
    icon: 'bag',
    categories: ['Fashion', 'Cosmetics', 'Phone Accessories', 'Home', 'Stationery', 'Gadgets'],
    settings: { ...DEFAULT_SETTINGS },
  },
  'small-store': {
    key: 'small-store',
    labelEn: 'Small store',
    labelBn: 'ছোট দোকান',
    landing: '/small-store',
    icon: 'building',
    categories: ['Tea & Snacks', 'Stationery', 'Pharmacy', 'Grocery', 'Electronics', 'Hardware', 'Other'],
    settings: { ...DEFAULT_SETTINGS },
  },
  clothing: {
    key: 'clothing',
    labelEn: 'Clothing',
    labelBn: 'কাপড়ের দোকান',
    landing: '/clothing',
    icon: 'shirt',
    categories: ["Women's Wear", "Men's Wear", "Kids' Wear", 'Panjabi & Kurta', 'Saree & Three Piece', 'Winter Wear', 'Accessories', 'Footwear'],
    settings: { ...DEFAULT_SETTINGS, lead_time_days: 5, cover_days: 45, horizon_days: 30 },
  },
};

// Old keys stay readable so saved data and old links do not break.
const ALIASES: Record<string, StoreKey> = {
  supershop: 'supershop',
  'online-seller': 'online-seller',
  onlineseller: 'online-seller',
  'small-store': 'small-store',
  'small-business': 'small-store',
  smallbusiness: 'small-store',
  clothing: 'clothing',
  clothes: 'clothing',
};

export function normalizeStoreKey(value: unknown): StoreKey | null {
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase();
  return ALIASES[key] ?? null;
}

export function isStoreKey(value: unknown): value is StoreKey {
  return typeof value === 'string' && (SHOP_TYPE_KEYS as string[]).includes(value);
}

export function shopLabel(key: StoreKey, lang: 'bn' | 'en'): string {
  return lang === 'bn' ? SHOP_TYPES[key].labelBn : SHOP_TYPES[key].labelEn;
}

export function sanitizeSettings(raw: unknown, fallback: ShopSettings = DEFAULT_SETTINGS): ShopSettings {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const n = (key: keyof ShopSettings, min: number, max: number) => {
    const v = Number(src[key]);
    return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback[key];
  };
  return {
    lead_time_days: Math.round(n('lead_time_days', 0, 60)),
    review_days: Math.round(n('review_days', 1, 30)),
    service_level: n('service_level', 0.5, 0.999),
    cover_days: Math.round(n('cover_days', 7, 180)),
    horizon_days: Math.round(n('horizon_days', 7, 90)),
  };
}
