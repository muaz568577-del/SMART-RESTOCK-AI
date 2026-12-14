import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function StoreLayout({ children, search, onSearch }: { children: ReactNode; search?: string; onSearch?: (v: string) => void }) {
  const { cartCount, toggleLang, t } = useApp();
  const navigate = useNavigate();

  return (
    <div className="store-shell">
      <div className="bg-[#0f9d8a] px-4 py-1.5 text-center text-[11px] font-medium text-white">{t('store.demoBanner')}</div>

      <header className="sticky top-0 z-20 border-b border-[#e6e9ee] bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/store" className="flex shrink-0 items-center gap-2 no-underline">
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[#0f9d8a] text-[13px] font-bold text-white">S</span>
            <span className="text-[16px] font-bold tracking-tight text-[#0f9d8a]">ShopIQ</span>
          </Link>
          <div className="flex flex-1 items-center gap-2">
            <div className="relative w-full">
              <Search size={15} strokeWidth={1.9} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a929c]" aria-hidden="true" />
              <input
                className="h-9 w-full rounded-lg border border-[#dfe3e8] bg-[#f8f9fb] pl-9 pr-3 text-[13px] text-[#1b1f23] outline-none placeholder:text-[#8a929c] focus:border-[#0f9d8a]"
                placeholder={t('store.searchPlaceholder')}
                value={search ?? ''}
                onChange={(e) => onSearch?.(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && onSearch) navigate('/store');
                }}
                aria-label={t('store.searchLabel')}
              />
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={toggleLang}>
            {t('common.language')}
          </button>
          <Link to="/store/cart" className="btn btn-primary btn-sm relative">
            <ShoppingCart size={15} strokeWidth={1.9} aria-hidden="true" />
            {t('store.cart')}
            {cartCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#e5484d] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            ) : null}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-5">{children}</main>

      <footer className="mt-8 border-t border-[#e6e9ee] bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-[11.5px] text-[#6b7580] sm:flex-row">
          <p>ShopIQ · {t('store.footerBy')}</p>
          <div className="flex items-center gap-3">
            <Link to="/app" className="text-[#0f9d8a] no-underline hover:underline">
              {t('store.dashboard')}
            </Link>
            <Link to="/" className="text-[#0f9d8a] no-underline hover:underline">
              {t('app.name')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
