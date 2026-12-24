import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartLine, Dataset, Lang, StoreKey } from '../types';
import { format, type TextKey } from '../i18n';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import {
  DEFAULT_SETTINGS,
  SHOP_TYPES,
  normalizeStoreKey,
  sanitizeSettings,
  type ShopSettings,
} from '../lib/shopTypes';

export interface ShopState {
  name: string;
  shop_type: StoreKey;
  settings: ShopSettings;
  categories: string[];
}

export interface ShopUpdate {
  name: string;
  shopType: StoreKey;
  settings: ShopSettings;
  categories: string[];
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

type CategoryRow = { name: string | null; position: number | null };
type ShopRow = {
  id: string;
  name: string;
  shop_type: string;
  settings: unknown;
  setup_completed_at: string | null;
};

function readStoreType(): StoreKey {
  const fromUrl = new URLSearchParams(window.location.search).get('type');
  return normalizeStoreKey(fromUrl) ?? 'supershop';
}

function defaultShop(type: StoreKey): ShopState {
  return {
    name: 'Your shop',
    shop_type: type,
    settings: { ...SHOP_TYPES[type].settings },
    categories: [...SHOP_TYPES[type].categories],
  };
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

function cleanCategories(list: string[], fallback: string[]): string[] {
  const cats = Array.from(new Set(list.map((c) => c.trim()).filter(Boolean))).slice(0, 40);
  return cats.length ? cats : [...fallback];
}

function buildShop(input: ShopUpdate): ShopState {
  const type = input.shopType;
  return {
    name: input.name.trim().slice(0, 120) || 'Your shop',
    shop_type: type,
    settings: sanitizeSettings(input.settings, SHOP_TYPES[type].settings ?? DEFAULT_SETTINGS),
    categories: cleanCategories(input.categories, SHOP_TYPES[type].categories),
  };
}

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: (key: TextKey, vars?: Record<string, string | number>) => string;
  shop: ShopState;
  setShopType: (s: StoreKey) => void;
  updateShop: (input: ShopUpdate) => Promise<SaveResult>;
  completeSetup: (input: ShopUpdate) => Promise<SaveResult>;
  shopLoading: boolean;
  shopError: string | null;
  needsSetup: boolean;
  retryShopLoad: () => void;
  storeType: StoreKey;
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
  const { user, loading: authLoading } = useAuth();
  const [lang, setLangState] = useState<Lang>(readLang);
  const [initialType] = useState<StoreKey>(readStoreType);
  const [shop, setShop] = useState<ShopState>(() => defaultShop(initialType));
  const [uploaded, setUploaded] = useState<Dataset | null>(null);
  const [orders, setOrders] = useState<Record<string, number>>({});
  const [cart, setCart] = useState<CartLine[]>(readCart);

  // Signed-in shop state: loaded from Supabase, one row per auth user.
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [remoteShopId, setRemoteShopId] = useState<string | null>(null);
  const [setupDone, setSetupDone] = useState(true);
  const [shopError, setShopError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const storeType: StoreKey = shop.shop_type;
  const authUserId = user?.id ?? null;

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem('demandiq.lang', l);
    document.documentElement.lang = l;
  }, []);

  const toggleLang = useCallback(() => setLang(lang === 'bn' ? 'en' : 'bn'), [lang, setLang]);

  // Remove old local shop/order caches from earlier demo versions.
  useEffect(() => {
    try {
      localStorage.removeItem('demandiq.shop.v1');
      localStorage.removeItem('demandiq.storeType');
      localStorage.removeItem('demandiq.orders');
    } catch {
      /* storage blocked: nothing to clear */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('demandiq.cart', JSON.stringify(cart));
  }, [cart]);

  // Load (or create once) the shop for the signed-in user.
  useEffect(() => {
    if (authLoading) return undefined;
    const client = supabase;
    if (!authUserId || !client) {
      setLoadedUserId(null);
      setRemoteShopId(null);
      setSetupDone(true);
      setShopError(null);
      setShop(defaultShop(readStoreType()));
      return undefined;
    }

    let cancelled = false;
    const userId = authUserId;
    const currentUser = user;

    (async () => {
      try {
        const selectShop = () =>
          client
            .from('shops')
            .select('id, name, shop_type, settings, setup_completed_at')
            .eq('owner_id', userId)
            .maybeSingle();

        let { data: row, error } = await selectShop();
        if (error) throw error;

        // No shop row yet (for example the DB trigger did not run): add one.
        // on conflict do nothing + unique(owner_id) makes duplicates impossible.
        if (!row) {
          const type = readStoreType();
          const meta = (currentUser?.user_metadata ?? {}) as Record<string, unknown>;
          const rawName = [meta.shop_name, meta.full_name, meta.name, currentUser?.email?.split('@')[0]].find(
            (v): v is string => typeof v === 'string' && v.trim().length > 0,
          );
          const name = (rawName ?? 'Your shop').trim().slice(0, 120) || 'Your shop';
          const inserted = await client
            .from('shops')
            .upsert(
              { owner_id: userId, name, shop_type: type },
              { onConflict: 'owner_id', ignoreDuplicates: true },
            );
          if (cancelled) return;
          if (inserted.error) throw inserted.error;
          const again = await selectShop();
          if (again.error) throw again.error;
          if (!again.data) throw new Error('Shop row was not created.');
          row = again.data;
        }

        const andCats = await client
          .from('shop_categories')
          .select('name, position')
          .eq('shop_id', row.id)
          .order('position', { ascending: true });
        if (cancelled) return;
        if (andCats.error) throw andCats.error;

        const shopRow = row as ShopRow;
        const type = normalizeStoreKey(shopRow.shop_type) ?? 'supershop';
        const catNames = ((andCats.data ?? []) as CategoryRow[])
          .map((c) => (typeof c.name === 'string' ? c.name.trim() : ''))
          .filter(Boolean);

        setShop({
          name: (shopRow.name || 'Your shop').trim().slice(0, 120) || 'Your shop',
          shop_type: type,
          settings: sanitizeSettings(shopRow.settings, SHOP_TYPES[type].settings),
          categories: catNames.length ? Array.from(new Set(catNames)).slice(0, 40) : [...SHOP_TYPES[type].categories],
        });
        setRemoteShopId(shopRow.id);
        setSetupDone(Boolean(shopRow.setup_completed_at));
        setShopError(null);
        setLoadedUserId(userId);
      } catch (err) {
        if (cancelled) return;
        setShopError(err instanceof Error ? err.message : 'Could not load the shop.');
        setRemoteShopId(null);
        setSetupDone(false);
        setLoadedUserId(userId);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authUserId, authLoading, reloadKey, user]);

  const saveRemoteShop = useCallback(
    async (next: ShopState, markSetup: boolean): Promise<SaveResult> => {
      if (!authUserId) return { ok: true };
      const client = supabase;
      if (!client || !remoteShopId) return { ok: false, error: 'Shop is not loaded.' };

      const patch: Record<string, unknown> = {
        name: next.name,
        shop_type: next.shop_type,
        settings: next.settings,
      };
      if (markSetup) patch.setup_completed_at = new Date().toISOString();

      const { error } = await client
        .from('shops')
        .update(patch)
        .eq('id', remoteShopId)
        .eq('owner_id', authUserId);
      if (error) return { ok: false, error: error.message };

      const del = await client.from('shop_categories').delete().eq('shop_id', remoteShopId);
      if (del.error) return { ok: false, error: del.error.message };

      if (next.categories.length) {
        const rows = next.categories.map((name, position) => ({
          shop_id: remoteShopId,
          name,
          position,
        }));
        const ins = await client.from('shop_categories').insert(rows);
        if (ins.error) return { ok: false, error: ins.error.message };
      }

      if (markSetup) setSetupDone(true);
      return { ok: true };
    },
    [authUserId, remoteShopId],
  );

  // A new store type uses its own categories and settings. Drop the old upload.
  const setShopType = useCallback(
    (s: StoreKey) => {
      if (shop.shop_type === s) return;
      const next: ShopState = {
        name: shop.name,
        shop_type: s,
        settings: { ...SHOP_TYPES[s].settings },
        categories: [...SHOP_TYPES[s].categories],
      };
      setUploaded(null);
      setShop(next);
      if (authUserId) {
        void saveRemoteShop(next, false).then((res) => {
          if (!res.ok && !shopError) setShop(shop);
        });
      }
    },
    [shop, authUserId, saveRemoteShop, shopError],
  );

  const updateShop = useCallback(
    async (input: ShopUpdate): Promise<SaveResult> => {
      const prev = shop;
      const next = buildShop(input);
      if (prev.shop_type !== next.shop_type) setUploaded(null);
      setShop(next);
      const res = await saveRemoteShop(next, false);
      if (!res.ok) setShop(prev);
      return res;
    },
    [shop, saveRemoteShop],
  );

  const completeSetup = useCallback(
    async (input: ShopUpdate): Promise<SaveResult> => {
      const next = buildShop(input);
      const res = await saveRemoteShop(next, true);
      if (res.ok) setShop(next);
      return res;
    },
    [saveRemoteShop],
  );

  const retryShopLoad = useCallback(() => {
    setShopError(null);
    setLoadedUserId(null);
    setReloadKey((k) => k + 1);
  }, []);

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

  const shopLoading = Boolean(authUserId) && loadedUserId !== authUserId;
  const needsSetup = Boolean(authUserId) && loadedUserId === authUserId && !shopError && !setupDone;

  const value = useMemo<AppState>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: (key: TextKey, vars?: Record<string, string | number>) => format(key, lang, vars),
      shop,
      setShopType,
      updateShop,
      completeSetup,
      shopLoading,
      shopError,
      needsSetup,
      retryShopLoad,
      storeType,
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
    [
      lang,
      setLang,
      toggleLang,
      shop,
      setShopType,
      updateShop,
      completeSetup,
      shopLoading,
      shopError,
      needsSetup,
      retryShopLoad,
      storeType,
      uploaded,
      orders,
      placeOrder,
      cart,
      addToCart,
      setCartQty,
      clearCart,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
