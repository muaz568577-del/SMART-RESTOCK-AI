import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, AlertTriangle, ArrowRight, Banknote, Hourglass, PartyPopper, ReceiptText, SearchCheck, Sparkles, Stethoscope } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getDataset } from '../lib/api';
import { kpis, rowsOf, STORE_META } from '../lib/derive';
import { formatDate, number, taka } from '../lib/format';
import type { StoreKey } from '../types';
import { GlassCard } from '../components/ui';
import ScrollStory from '../components/ScrollStory';
import { BrandLockup } from '../components/Brand';

const CONFIG = {
  supershop: {
    accent: 'rgba(197,139,176,0.5)',
  },
  'online-seller': {
    accent: 'rgba(139,92,246,0.4)',
  },
  'small-business': {
    accent: 'rgba(61,214,140,0.35)',
  },
} as const;

const FEATURES = [
  { Icon: Hourglass, title: 'land.f1Title', body: 'land.f1Body' },
  { Icon: ReceiptText, title: 'land.f2Title', body: 'land.f2Body' },
  { Icon: Banknote, title: 'land.f3Title', body: 'land.f3Body' },
  { Icon: Stethoscope, title: 'land.f4Title', body: 'land.f4Body' },
  { Icon: PartyPopper, title: 'land.f5Title', body: 'land.f5Body' },
  { Icon: SearchCheck, title: 'land.f6Title', body: 'land.f6Body' },
] as const;

export default function Landing({ forcedType }: { forcedType?: StoreKey }) {
  const { lang, toggleLang, setStoreType, t } = useApp();
  const type: StoreKey = forcedType ?? 'supershop';
  const config = CONFIG[type];

  useEffect(() => {
    document.title = lang === 'bn' ? 'Smart Restock AI — চাহিদার পূর্বাভাস' : 'Smart Restock AI — Demand forecast';
  }, [lang]);

  const { data } = useQuery({ queryKey: ['landing', type], queryFn: () => getDataset(type), staleTime: 60_000 });
  const dataset = data?.data ?? null;
  const stats = dataset ? kpis(dataset) : null;
  const sample = dataset ? rowsOf(dataset).filter((r) => r.rec.status === 'urgent').sort((a, b) => b.rec.lost_sales_exposure - a.rec.lost_sales_exposure)[0] : null;
  const metrics = dataset?.metrics.filter((m) => m.wape !== null && m.baseline_wape !== null) ?? [];
  const avgWape = metrics.length ? metrics.reduce((s, m) => s + (m.wape ?? 0), 0) / metrics.length : null;
  const avgBase = metrics.length ? metrics.reduce((s, m) => s + (m.baseline_wape ?? 0), 0) / metrics.length : null;
  const better = metrics.filter((m) => (m.wape ?? 0) < (m.baseline_wape ?? Infinity)).length;

  const start = () => {
    setStoreType(type);
  };

  const typeKey = type === 'online-seller' ? 'online' : type === 'small-business' ? 'small' : 'supershop';

  return (
    <div className="relative min-h-screen">
      <div className="app-bg" aria-hidden="true" />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <BrandLockup />
        </Link>
        <div className="flex items-center gap-2">
          <nav className="hidden items-center gap-1 sm:flex">
            <a className="chip" href="#features">{t('land.features')}</a>
            <a className="chip" href="#how">{t('land.how')}</a>
            <a className="chip" href="#transparency">{t('land.transparency')}</a>
          </nav>
          <button type="button" className="chip" onClick={toggleLang}>{t('common.language')}</button>
          <Link to="/app" onClick={start} className="btn btn-primary btn-sm hidden sm:inline-flex">{t('land.seeDemo')}</Link>
        </div>
      </header>

      <ScrollStory />

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        {/* Hero */}
        <section className="grid items-center gap-8 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:py-14">
          <div className="fade-up">
            <span className="tag tag-accent">{t(`land.badge.${typeKey}` as const)}</span>
            <h1 className="mt-4 text-[32px] font-bold leading-[1.15] tracking-tight sm:text-[44px] sm:leading-[1.1]">
              {t(`land.title.${typeKey}` as const)}
            </h1>
            <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-[var(--muted)]">{t(`land.sub.${typeKey}` as const)}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/app" onClick={start} className="btn btn-primary">
                {t('land.seeDemo')}
                <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
              </Link>
              <Link to="/app/upload" onClick={start} className="btn btn-secondary">
                {t('land.uploadCsv')}
              </Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] text-[var(--muted)]">
              <li className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" aria-hidden="true" /> {t('land.banglaFirst')}</li>
              <li className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" /> {t('land.riskTaka')}</li>
              <li className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--warn)]" aria-hidden="true" /> {t('land.decisionFirst')}</li>
            </ul>
          </div>

          {/* Glass mockup */}
          <div className="relative fade-up">
            <div
              className="pointer-events-none absolute -inset-6 rounded-[36px] opacity-70 blur-2xl"
              style={{ background: `radial-gradient(circle at 60% 30%, ${config.accent}, transparent 70%)` }}
              aria-hidden="true"
            />
            <div className="glass relative overflow-hidden p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">{t('overview.title')}</p>
                <span className="tag tag-accent">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  {t('app.synthetic')}
                </span>
              </div>
              <p className="mt-2 text-[16px] font-semibold leading-snug">
                {t('land.mockOrder', { n: number(stats?.urgent ?? 4, lang) })}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="glass-soft p-3">
                  <p className="text-[10.5px] text-[var(--muted)]">{t('overview.kpiRisk')}</p>
                  <p className="num mt-1 text-[20px] font-semibold text-[#ffb3b1]">{stats ? taka(stats.moneyAtRisk, lang) : taka(null, lang)}</p>
                </div>
                <div className="glass-soft p-3">
                  <p className="text-[10.5px] text-[var(--muted)]">{t('overview.kpiStock')}</p>
                  <p className="num mt-1 text-[20px] font-semibold">{stats ? taka(stats.stockValue, lang) : taka(null, lang)}</p>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {(dataset ? rowsOf(dataset).filter((r) => r.rec.status !== 'ok').slice(0, 3) : []).map((r) => (
                  <div key={r.product.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                    <span className="truncate text-[12px]">{lang === 'bn' ? r.product.name_bn : r.product.name}</span>
                    <span className="tag tag-danger">
                      <AlertCircle size={12} strokeWidth={2} aria-hidden="true" />
                      {number(Math.round(r.rec.days_of_cover), lang)} {t('land.dayUnit')}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-lg border border-white/[0.08] bg-white/[0.03] p-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
                <Sparkles size={13} strokeWidth={1.9} className="mr-1 inline align-[-2px] text-[var(--accent-2)]" aria-hidden="true" />
                {sample ? (lang === 'bn' ? sample.rec.reason_bn : sample.rec.reason_en) : t('land.mockEmpty')}
              </div>
            </div>
          </div>
        </section>

        {/* Problem */}
        <section className="grid gap-3 py-8 sm:grid-cols-2">
          <GlassCard className="p-5">
            <span className="tag tag-danger">
              <AlertCircle size={12} strokeWidth={2} aria-hidden="true" />
              {t('land.stockout')}
            </span>
            <h3 className="mt-2 text-[16px] font-semibold">{t('land.stockoutTitle')}</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">{t('land.stockoutBody')}</p>
          </GlassCard>
          <GlassCard className="p-5">
            <span className="tag tag-warn">
              <AlertTriangle size={12} strokeWidth={2} aria-hidden="true" />
              {t('land.overstock')}
            </span>
            <h3 className="mt-2 text-[16px] font-semibold">{t('land.overstockTitle')}</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">{t('land.overstockBody')}</p>
          </GlassCard>
        </section>

        {/* How it works */}
        <section id="how" className="py-8">
          <h2 className="text-[22px] font-semibold tracking-tight">{t('land.how')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {(['land.step1', 'land.step2', 'land.step3'] as const).map((key, i) => (
              <GlassCard key={key} hover className="p-5">
                <span className="grid h-9 w-9 place-items-center rounded-[8px] border border-white/12 bg-white/5 text-[13px] font-semibold text-[var(--accent-2)]">
                  {number(i + 1, lang)}
                </span>
                <p className="mt-3 text-[13px] leading-relaxed">{t(key)}</p>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-8">
          <h2 className="text-[22px] font-semibold tracking-tight">{t('land.features')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ Icon, title, body }) => (
              <GlassCard key={title} hover className="p-5">
                <span className="grid h-10 w-10 place-items-center rounded-[10px] border border-white/10 bg-white/5 text-[var(--accent-2)]" aria-hidden="true">
                  <Icon size={18} strokeWidth={1.8} />
                </span>
                <h3 className="mt-3 text-[14px] font-semibold">{t(title)}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">{t(body)}</p>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* Sample advice */}
        {sample ? (
          <section className="py-8">
            <h2 className="text-[22px] font-semibold tracking-tight">{t('land.sample')}</h2>
            <GlassCard className="mt-4 overflow-hidden p-0">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <p className="text-[13px] leading-relaxed">{lang === 'bn' ? sample.rec.reason_bn : sample.rec.reason_en}</p>
                  <p className="mt-2 text-[11px] text-[var(--muted)]">
                    {t('land.modelLabel')}: {sample.metric?.model ?? '—'} · {t('land.dataLabel')}: {dataset ? `${formatDate(dataset.meta.history_start, lang)} – ${formatDate(dataset.meta.history_end, lang)}` : '—'}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:w-[320px]">
                  <MiniStat label={t('land.orderLabel')} value={number(sample.rec.reorder_qty, lang)} />
                  <MiniStat label={t('land.daysLabel')} value={number(Math.round(sample.rec.days_of_cover), lang)} />
                  <MiniStat label={t('mar.lostSales')} value={taka(sample.rec.lost_sales_exposure, lang)} />
                </div>
              </div>
            </GlassCard>
          </section>
        ) : null}

        {/* Transparency */}
        <section id="transparency" className="py-8">
          <h2 className="text-[22px] font-semibold tracking-tight">{t('land.transparency')}</h2>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-[var(--muted)]">{t('land.transparencyBody')}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <GlassCard className="p-5">
              <p className="text-[11px] text-[var(--muted)]">{t('land.avgWape')}</p>
              <p className="num mt-1 text-[26px] font-semibold">{avgWape !== null ? `${number(avgWape, lang, 1)}%` : '—'}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <p className="text-[11px] text-[var(--muted)]">{t('land.baselineWape')}</p>
              <p className="num mt-1 text-[26px] font-semibold text-[var(--muted)]">{avgBase !== null ? `${number(avgBase, lang, 1)}%` : '—'}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <p className="text-[11px] text-[var(--muted)]">{t('land.betterThanBaseline')}</p>
              <p className="num mt-1 text-[26px] font-semibold text-[var(--ok)]">{metrics.length ? `${number(better, lang)}/${number(metrics.length, lang)}` : '—'}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <p className="text-[11px] text-[var(--muted)]">{t('land.dataLabel')}</p>
              <p className="num mt-1 text-[26px] font-semibold">{dataset ? t('land.dayCount', { n: number(dataset.meta.history_days, lang) }) : '—'}</p>
            </GlassCard>
          </div>
        </section>

        {/* CTA */}
        <section className="py-8">
          <GlassCard className="relative overflow-hidden p-6 sm:p-8">
            <div className="pointer-events-none absolute inset-0 opacity-80" style={{ background: `radial-gradient(60% 120% at 100% 0%, ${config.accent}, transparent 60%)` }} aria-hidden="true" />
            <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[22px] font-semibold tracking-tight">{t('land.cta')}</h2>
                <p className="mt-1 text-[12.5px] text-[var(--muted)]">{t('land.ctaBody')}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to="/app" onClick={start} className="btn btn-primary">
                  {t('land.seeDemo')}
                  <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                </Link>
                <Link to="/store" className="btn btn-ghost">{t('common.openStore')}</Link>
              </div>
            </div>
          </GlassCard>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-[11px] text-[var(--muted)] sm:flex-row sm:px-6">
          <p>{t('app.name')} · {t('land.footerTagline')}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/supershop" className="hover:text-white">{lang === 'bn' ? STORE_META.supershop.labelBn : STORE_META.supershop.labelEn}</Link>
            <Link to="/online-seller" className="hover:text-white">{lang === 'bn' ? STORE_META['online-seller'].labelBn : STORE_META['online-seller'].labelEn}</Link>
            <Link to="/small-business" className="hover:text-white">{lang === 'bn' ? STORE_META['small-business'].labelBn : STORE_META['small-business'].labelEn}</Link>
            <span aria-hidden="true">·</span>
            <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-white">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-soft p-2.5 text-center">
      <p className="text-[10px] text-[var(--muted)]">{label}</p>
      <p className="num mt-1 text-[14px] font-semibold">{value}</p>
    </div>
  );
}
