import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Banknote,
  Building2,
  CalendarDays,
  HeartPulse,
  LayoutDashboard,
  LineChart,
  MoreHorizontal,
  PackageSearch,
  ShoppingBag,
  ShoppingCart,
  Store,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useStoreData } from '../lib/hooks';
import { STORE_META } from '../lib/derive';
import type { StoreKey } from '../types';
import { DemoBadge } from './ui';
import { BrandLockup } from './Brand';
import { formatDate } from '../lib/format';

const NAV = [
  { to: '/app', key: 'nav.dashboard', Icon: LayoutDashboard, end: true },
  { to: '/app/forecast', key: 'nav.forecast', Icon: LineChart },
  { to: '/app/restock', key: 'nav.restock', Icon: PackageSearch },
  { to: '/app/money-at-risk', key: 'nav.moneyAtRisk', Icon: Banknote },
  { to: '/app/stock-health', key: 'nav.stockHealth', Icon: HeartPulse },
  { to: '/app/events', key: 'nav.events', Icon: CalendarDays },
  { to: '/app/upload', key: 'nav.upload', Icon: UploadCloud },
] as const;

const STORE_ICONS = { store: Store, bag: ShoppingBag, building: Building2 } as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, toggleLang, storeType, setStoreType, cartCount, uploaded } = useApp();
  const { dataset, source } = useStoreData();
  const [moreOpen, setMoreOpen] = useState(false);
  const navigate = useNavigate();
  const businessName = lang === 'bn' ? dataset?.business.name_bn : dataset?.business.name;
  const moreItems = NAV.slice(4);
  const StoreIcon = STORE_ICONS[STORE_META[storeType].icon];

  return (
    <div className="relative min-h-screen">
      <div className="app-bg" aria-hidden="true" />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-4 left-4 z-30 hidden w-[248px] flex-col p-4 lg:flex glass">
        <Brand />
        <div className="mt-6 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item ? item.end : false}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition ${
                  isActive
                    ? 'bg-white/[0.12] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-[var(--muted)] hover:bg-white/[0.06] hover:text-white'
                }`
              }
            >
              <span className="grid h-7 w-7 place-items-center rounded-[8px] border border-white/10 bg-white/5" aria-hidden="true">
                <item.Icon size={16} strokeWidth={1.9} />
              </span>
              {t(item.key)}
            </NavLink>
          ))}
        </div>

        <div className="mt-auto space-y-2">
          <div className="glass-soft p-3">
            <p className="mb-2 text-[10.5px] uppercase tracking-wider text-[var(--muted)]">{t('common.category')}</p>
            <div className="grid grid-cols-3 gap-1">
              {(Object.keys(STORE_META) as StoreKey[]).map((key) => {
                const Icon = STORE_ICONS[STORE_META[key].icon];
                return (
                  <button
                    key={key}
                    type="button"
                    className="cursor-pointer rounded-lg px-1 py-2 text-[11px] leading-tight transition"
                    style={{
                      background: storeType === key ? 'rgba(197,139,176,0.22)' : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${storeType === key ? 'rgba(232,180,212,0.4)' : 'rgba(255,255,255,0.08)'}`,
                      color: storeType === key ? 'var(--text)' : 'var(--muted)',
                    }}
                    onClick={() => {
                      setStoreType(key);
                      navigate('/app');
                    }}
                    aria-pressed={storeType === key}
                  >
                    <span className="mb-1 flex justify-center" aria-hidden="true">
                      <Icon size={15} strokeWidth={1.9} />
                    </span>
                    {lang === 'bn' ? STORE_META[key].labelBn : STORE_META[key].labelEn}
                  </button>
                );
              })}
            </div>
          </div>
          <button type="button" className="btn btn-ghost w-full justify-start" onClick={toggleLang}>
            {t('common.language')}
          </button>
          <NavLink to="/store" className="btn btn-secondary w-full justify-start">
            <ShoppingCart size={16} strokeWidth={1.9} aria-hidden="true" /> {t('nav.store')}
            {cartCount > 0 ? <span className="tag tag-accent ml-auto">{cartCount}</span> : null}
          </NavLink>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-white/10 bg-[rgba(11,7,9,0.78)] px-4 py-3 backdrop-blur-xl lg:hidden">
        <Brand compact />
        <div className="flex items-center gap-2">
          <button type="button" className="chip" onClick={toggleLang}>
            {t('common.language')}
          </button>
          <NavLink to="/store" className="chip" aria-label={t('nav.store')}>
            <ShoppingCart size={15} strokeWidth={1.9} aria-hidden="true" />
            {cartCount > 0 ? cartCount : null}
          </NavLink>
        </div>
      </header>

      <main className="relative z-10 px-4 pb-28 pt-5 sm:px-6 lg:ml-[280px] lg:px-8 lg:pb-10 lg:pt-8">
        <div className="mx-auto w-full max-w-[1360px] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[12px] text-[var(--muted)]">
                {t('overview.welcome')}, <span className="font-semibold text-[var(--text)]">{businessName ?? '—'}</span>
              </p>
              <span className="tag tag-neutral">
                <StoreIcon size={13} strokeWidth={1.9} aria-hidden="true" />
                {lang === 'bn' ? STORE_META[storeType].labelBn : STORE_META[storeType].labelEn}
              </span>
              {uploaded ? <span className="tag tag-ok">{t('app.yourUpload')}</span> : <DemoBadge source={source} />}
            </div>
            {dataset ? (
              <p className="text-[11px] text-[var(--muted)]">
                {t('app.dataEnds')} {formatDate(dataset.meta?.history_end ?? '', lang, true)}
              </p>
            ) : null}
          </div>
          {children}
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[rgba(13,8,12,0.86)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.slice(0, 4).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item ? item.end : false}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[10.5px] ${
                  isActive ? 'text-[var(--accent-2)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <item.Icon size={18} strokeWidth={1.9} aria-hidden="true" />
              {t(item.key)}
            </NavLink>
          ))}
          <button
            type="button"
            className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-[10.5px] text-[var(--muted)]"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
          >
            <MoreHorizontal size={18} strokeWidth={1.9} aria-hidden="true" />
            {t('nav.more')}
          </button>
        </div>
        {moreOpen ? (
          <div className="border-t border-white/10 bg-[rgba(18,12,16,0.96)] px-4 py-3">
            <div className="grid grid-cols-2 gap-2">
              {[...moreItems, { to: '/store', key: 'nav.store', Icon: ShoppingCart } as const].map((item) => (
                <NavLink key={item.to} to={item.to} className="chip justify-start" onClick={() => setMoreOpen(false)}>
                  <item.Icon size={15} strokeWidth={1.9} aria-hidden="true" /> {t(item.key)}
                </NavLink>
              ))}
            </div>
          </div>
        ) : null}
      </nav>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <NavLink to="/" className="flex items-center gap-2.5 no-underline">
      <BrandLockup size={compact ? 32 : 38} nameClassName="text-white" />
    </NavLink>
  );
}
