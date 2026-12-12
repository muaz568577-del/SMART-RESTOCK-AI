import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export const CATEGORY_EMOJI: Record<string, string> = {
  grocery: '🌾',
  oil: '🫗',
  dairy: '🥛',
  drinks: '🥤',
  snacks: '🍪',
  saree: '🥻',
  threepiece: '👗',
  panjabi: '🧥',
  kurti: '👚',
  accessory: '👜',
  western: '👖',
  bridal: '👰',
  stationery: '✏️',
  electronics: '🔌',
  general: '📦',
};

export function StoreLayout({ children, search, onSearch }: { children: ReactNode; search?: string; onSearch?: (v: string) => void }) {
  const { cartCount, lang, toggleLang } = useApp();
  const navigate = useNavigate();

  return (
    <div className="store-shell">
      <div className="bg-[#0f9d8a] px-4 py-1.5 text-center text-[11px] font-medium text-white">
        {lang === 'bn' ? 'এটি একটি ডেমো স্টোর। আসল কেনাকাটা নয়।' : 'This is a demo store. Not real shopping.'}
      </div>

      <header className="sticky top-0 z-20 border-b border-[#e6e9ee] bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/store" className="flex shrink-0 items-center gap-2 no-underline">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0f9d8a] text-[13px] font-bold text-white">S</span>
            <span className="text-[16px] font-bold tracking-tight text-[#0f9d8a]">ShopIQ</span>
          </Link>
          <div className="flex flex-1 items-center gap-2">
            <input
              className="h-9 w-full rounded-lg border border-[#dfe3e8] bg-[#f8f9fb] px-3 text-[13px] text-[#1b1f23] outline-none placeholder:text-[#8a929c] focus:border-[#0f9d8a]"
              placeholder={lang === 'bn' ? 'পণ্য খুঁজুন…' : 'Search products…'}
              value={search ?? ''}
              onChange={(e) => onSearch?.(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && onSearch) navigate('/store');
              }}
              aria-label={lang === 'bn' ? 'পণ্য খুঁজুন' : 'Search products'}
            />
          </div>
          <button className="rounded-lg border border-[#dfe3e8] px-2.5 py-1.5 text-[11.5px] text-[#4a5560]" onClick={toggleLang}>
            {lang === 'bn' ? 'EN' : 'বাংলা'}
          </button>
          <Link to="/store/cart" className="relative flex items-center gap-1.5 rounded-lg bg-[#0f9d8a] px-3 py-2 text-[12.5px] font-semibold text-white no-underline">
            🛒 {lang === 'bn' ? 'কার্ট' : 'Cart'}
            {cartCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#e5484d] px-1 text-[10px] font-bold">{cartCount}</span>
            ) : null}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-5">{children}</main>

      <footer className="mt-8 border-t border-[#e6e9ee] bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-[11.5px] text-[#6b7580] sm:flex-row">
          <p>ShopIQ · {lang === 'bn' ? 'DemandIQ-এর ডেমো স্টোর' : 'demo store by DemandIQ'}</p>
          <div className="flex items-center gap-3">
            <Link to="/app" className="text-[#0f9d8a] no-underline hover:underline">{lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard'}</Link>
            <Link to="/" className="text-[#0f9d8a] no-underline hover:underline">DemandIQ</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
