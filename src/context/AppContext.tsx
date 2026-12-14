import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartLine, Dataset, Lang, StoreKey } from '../types';
import { format, type TextKey } from '../i18n';

const STORE_TYPES: StoreKey[] = ['supershop', 'online-seller', 'small-business'];

function readStoreType(): StoreKey {
  const fromUrl = new URLSearchParams(window.location.search).get('type');
  if (fromUrl && (STORE_TYPES as string[]).includes(fromUrl)) return fromUrl as StoreKey;
  const saved = localStorage.getItem('demandiq.storeType');
  return saved && (STORE_TYPES as string[]).includes(saved) ? (saved as StoreKey) : 'supershop';
}

function readLang(): Lang {
  const saved = localStorage.getItem('demandiq.lang');
  return saved === 'en' ? 'en' : 'bn';
}

function readCart(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem('demandiq.cart') ?? '[]');
    return Array.isArray(raw) ? raw.filter((l) => typeof l?.productId === 'string' && Number.isFinite(l?.qty)) : [];
  } catch {
    return [];
  }
}

function readOrders(): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem('demandiq.orders') ?? '{}') as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (typeof value === 'number' && value > 0) out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: (key: TextKey, vars?: Record<string, string | number>) => string;
  storeType: StoreKey;
  setStoreType: (s: StoreKey) => void;
  uploaded: Dataset | null;
  setUploaded: (d: Dataset | null) => void;
  orders: Record<string, number>;
  placeOrder: (lines: CartLine[]) => void;
  orderedIds: string[];
  cart: CartLine[];
  addToCart: (productId: string, qty?: number) => void;
  setCartQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  cartCount: number;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);
  const [storeType, setStoreTypeState] = useState<StoreKey>(readStoreType);
  const [uploaded, setUploaded] = useState<Dataset | null>(null);
  const [orders, setOrders] = useState<Record<string, number>>(readOrders);
  const [cart, setCart] = useState<CartLine[]>(readCart);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem('demandiq.lang', l);
    document.documentElement.lang = l;
  }, []);

  const toggleLang = useCallback(() => setLang(lang === 'bn' ? 'en' : 'bn'), [lang, setLang]);

  const setStoreType = useCallback((s: StoreKey) => {
    setStoreTypeState(s);
    localStorage.setItem('demandiq.storeType', s);
    setUploaded(null);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('demandiq.cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('demandiq.orders', JSON.stringify(orders));
  }, [orders]);

  const addToCart = useCallback((productId: string, qty = 1) => {
    setCart((prev) => {
      const found = prev.find((l) => l.productId === productId);
      if (found) return prev.map((l) => (l.productId === productId ? { ...l, qty: l.qty + qty } : l));
      return [...prev, { productId, qty }];
    });
  }, []);

  const setCartQty = useCallback((productId: string, qty: number) => {
    setCart((prev) => (qty <= 0 ? prev.filter((l) => l.productId !== productId) : prev.map((l) => (l.productId === productId ? { ...l, qty } : l))));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const placeOrder = useCallback((lines: CartLine[]) => {
    setOrders((prev) => {
      const next = { ...prev };
      for (const line of lines) next[line.productId] = (next[line.productId] ?? 0) + line.qty;
      return next;
    });
    setCart([]);
  }, []);

  const value = useMemo<AppState>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: (key: TextKey, vars?: Record<string, string | number>) => format(key, lang, vars),
      storeType,
      setStoreType,
      uploaded,
      setUploaded,
      orders,
      placeOrder,
      orderedIds: Object.keys(orders),
      cart,
      addToCart,
      setCartQty,
      clearCart,
      cartCount: cart.reduce((s, l) => s + l.qty, 0),
    }),
    [lang, setLang, toggleLang, storeType, setStoreType, uploaded, orders, placeOrder, cart, addToCart, setCartQty, clearCart],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
