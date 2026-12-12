import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useApp } from '../context/AppContext';
import { getDataset } from '../lib/api';
import { kpis, rowsOf } from '../lib/derive';
import { formatDate, number, taka } from '../lib/format';
import type { StoreKey } from '../types';
import { GlassCard } from '../components/ui';
import ScrollStory from '../components/ScrollStory';

const CONFIG = {
  supershop: {
    badge: { bn: 'মুদি ও সুপারশপের জন্য', en: 'For grocery and supershops' },
    title: { bn: 'ঈদের আগে চাল-তেল শেষ হবে কি? আগেই জানুন।', en: 'Will rice and oil run out before Eid? Know first.' },
    sub: {
      bn: 'DemandIQ আপনার নিজের বিক্রির ডেটা থেকে বলে দেয় কোন পণ্য কখন শেষ হবে, কত অর্ডার করবেন, আর না করলে কত টাকা হারাবেন।',
      en: 'DemandIQ uses your own sales data to say which product runs out, how much to order, and what it costs to wait.',
    },
    accent: 'rgba(197,139,176,0.5)',
  },
  'online-seller': {
    badge: { bn: 'ফেসবুক সেলার ও অনলাইন দোকানের জন্য', en: 'For Facebook sellers and online shops' },
    title: { bn: 'কোন ডিজাইন আবার আনবেন, কোনটা বাদ দেবেন — ডেটা বলবে।', en: 'Which design to restock, which to drop — let the data say.' },
    sub: {
      bn: 'অ্যাড চললে বিক্রি হঠাৎ বাড়ে। DemandIQ সেই লাফ ধরে, সাইজ ও ডিজাইনের হিসাব রাখে, আর কোন পণ্যে টাকা আটকে আছে দেখায়।',
      en: 'Ads make sales jump. DemandIQ catches the jump, tracks designs and sizes, and shows where cash is stuck.',
    },
    accent: 'rgba(139,92,246,0.4)',
  },
  'small-business': {
    badge: { bn: 'ছোট স্টেশনারি ও ইলেকট্রনিক্স দোকানের জন্য', en: 'For small stationery and electronics shops' },
    title: { bn: 'কম টাকায় কোন পণ্য আনলে বেশি লাভ — আজই জানুন।', en: 'What to buy with little cash to earn more — know today.' },
    sub: {
      bn: 'সীমিত পুঁজিতে কোন পণ্য আগে কিনবেন, কোনটা পরে — DemandIQ টাকার হিসাবে সাজিয়ে দেয়।',
      en: 'With limited cash, DemandIQ ranks what to buy first and what can wait, in taka.',
    },
    accent: 'rgba(61,214,140,0.35)',
  },
} as const;

export default function Landing({ forcedType }: { forcedType?: StoreKey }) {
  const { lang, toggleLang, setStoreType, t } = useApp();
  const type: StoreKey = forcedType ?? 'supershop';
  const config = CONFIG[type];

  useEffect(() => {
    document.title = lang === 'bn' ? 'DemandIQ — স্মার্ট রিস্টক' : 'DemandIQ — Smart Restock';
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

  return (
    <div className="relative min-h-screen">
      <div className="app-bg" aria-hidden="true" />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <span
            className="grid h-9 w-9 place-items-center rounded-xl text-[15px] font-bold text-[#2a0f1e]"
            style={{ background: 'linear-gradient(135deg,#f4cfe4,#c58bb0 60%,#9b6486)', boxShadow: '0 0 18px rgba(197,139,176,0.45)' }}
            aria-hidden="true"
          >
            IQ
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold tracking-tight">DemandIQ</span>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">Smart Restock</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <nav className="hidden items-center gap-1 sm:flex">
            <a className="chip" href="#features">{t('land.features')}</a>
            <a className="chip" href="#how">{t('land.how')}</a>
            <a className="chip" href="#transparency">{t('land.transparency')}</a>
          </nav>
          <button className="chip" onClick={toggleLang}>{t('common.language')}</button>
          <Link to="/app" onClick={start} className="btn btn-primary btn-sm hidden sm:inline-flex">{t('land.seeDemo')}</Link>
        </div>
      </header>

      <ScrollStory />

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        {/* Hero */}
        <section className="grid items-center gap-8 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:py-14">
          <div className="fade-up">
            <span className="tag tag-accent">{lang === 'bn' ? config.badge.bn : config.badge.en}</span>
            <h1 className="mt-4 text-[32px] font-bold leading-[1.15] tracking-tight sm:text-[44px] sm:leading-[1.1]">
              {lang === 'bn' ? config.title.bn : config.title.en}
            </h1>
            <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-[var(--muted)]">{lang === 'bn' ? config.sub.bn : config.sub.en}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/app" onClick={start} className="btn btn-primary">{t('land.seeDemo')} →</Link>
              <Link to="/app/upload" onClick={start} className="btn">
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
                <span className="tag tag-accent">● {t('app.synthetic')}</span>
              </div>
              <p className="mt-2 text-[16px] font-semibold leading-snug">
                {lang === 'bn' ? `আজ ${stats?.urgent ?? 4}টি পণ্য এখনই অর্ডার করুন।` : `Order ${stats?.urgent ?? 4} products today.`}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="glass-soft p-3">
                  <p className="text-[10.5px] text-[var(--muted)]">{t('overview.kpiRisk')}</p>
                  <p className="num mt-1 text-[20px] font-semibold text-[#ffb3b1]">{stats ? taka(stats.moneyAtRisk, lang) : '৳ —'}</p>
                </div>
                <div className="glass-soft p-3">
                  <p className="text-[10.5px] text-[var(--muted)]">{t('overview.kpiStock')}</p>
                  <p className="num mt-1 text-[20px] font-semibold">{stats ? taka(stats.stockValue, lang) : '৳ —'}</p>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                {(dataset ? rowsOf(dataset).filter((r) => r.rec.status !== 'ok').slice(0, 3) : []).map((r) => (
                  <div key={r.product.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                    <span className="truncate text-[12px]">{lang === 'bn' ? r.product.name_bn : r.product.name}</span>
                    <span className="tag tag-danger">🔴 {number(Math.round(r.rec.days_of_cover), lang)} {lang === 'bn' ? 'দিন' : 'd'}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
                <span className="text-[var(--accent-2)]" aria-hidden="true">✦ </span>
                {sample
                  ? (lang === 'bn' ? sample.rec.reason_bn : sample.rec.reason_en)
                  : lang === 'bn'
                    ? 'আপনার ডেটা থেকে পরামর্শ এখানে দেখাবে।'
                    : 'Advice from your data appears here.'}
              </div>
            </div>
          </div>
        </section>

        {/* Problem */}
        <section className="grid gap-3 py-8 sm:grid-cols-2">
          <GlassCard className="p-5">
            <span className="tag tag-danger">🔴 {lang === 'bn' ? 'স্টক আউট' : 'Stockout'}</span>
            <h3 className="mt-2 text-[16px] font-semibold">{lang === 'bn' ? 'জনপ্রিয় পণ্য শেষ হয়ে যায়' : 'A popular product runs out'}</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
              {lang === 'bn' ? 'সাপ্লায়ার আসতে কয়েক দিন লাগে। বিক্রি হারায়, ক্রেতা চলে যায়।' : 'The supplier takes days. Sales are lost and customers leave.'}
            </p>
          </GlassCard>
          <GlassCard className="p-5">
            <span className="tag tag-warn">🟡 {lang === 'bn' ? 'ওভারস্টক' : 'Overstock'}</span>
            <h3 className="mt-2 text-[16px] font-semibold">{lang === 'bn' ? 'বেশি কিনলে টাকা আটকে যায়' : 'Buying too much ties up cash'}</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
              {lang === 'bn' ? 'মেয়াদ শেষ হয়, জায়গা নষ্ট হয়, নগদ টাকা ব্লক থাকে।' : 'Stock expires, space is wasted, and cash is blocked.'}
            </p>
          </GlassCard>
        </section>

        {/* How it works */}
        <section id="how" className="py-8">
          <h2 className="text-[22px] font-semibold tracking-tight">{t('land.how')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { n: '১', bn: 'নিজের CSV দিন বা ডেমো ডেটা বাছুন', en: 'Give your CSV or pick demo data' },
              { n: '২', bn: 'সিস্টেম পূর্বাভাস ও ঝুঁকি হিসাব করে', en: 'The system forecasts and measures risk' },
              { n: '৩', bn: 'আজ কী অর্ডার করবেন, কত টাকা ঝুঁকিতে — স্পষ্ট দেখুন', en: 'See what to order today and the money at risk' },
            ].map((step, i) => (
              <GlassCard key={step.n} hover className="p-5">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/12 bg-white/5 text-[13px] font-semibold text-[var(--accent-2)]">{lang === 'bn' ? step.n : i + 1}</span>
                <p className="mt-3 text-[13px] leading-relaxed">{lang === 'bn' ? step.bn : step.en}</p>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-8">
          <h2 className="text-[22px] font-semibold tracking-tight">{t('land.features')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: '⏳', bn: ['কখন শেষ হবে', 'প্রতিটি পণ্যের দিনের হিসাব, লিড টাইমসহ।'], en: ['When it runs out', 'Days of cover for every product, with lead time.'] },
              { icon: '🧾', bn: ['কত অর্ডার, কেন', 'প্রতিটি সংখ্যার পেছনে সেফটি স্টক ও চাহিদার হিসাব।'], en: ['How much, and why', 'Every number shows safety stock and demand.'] },
              { icon: '৳', bn: ['ঝুঁকি টাকায়', 'না করলে কত বিক্রি হারাবেন, কত টাকা আটকে আছে।'], en: ['Risk in taka', 'Lost sales and stuck cash, side by side.'] },
              { icon: '🩺', bn: ['স্টক স্বাস্থ্য', 'দ্রুত, স্বাভাবিক, ধীর ও অচল পণ্য আলাদা।'], en: ['Stock health', 'Fast, healthy, slow and dead products.'] },
              { icon: '🎉', bn: ['ঈদ ও বৈশাখ', 'প্রতি বছরের আসল তারিখ, চাহিদার বৃদ্ধি মাপা।'], en: ['Eid and Boishakh', 'Real yearly dates, measured uplift.'] },
              { icon: '🔍', bn: ['সৎ মূল্যায়ন', 'WAPE ও বায়াস বেসলাইনের সাথে দেখা যায়।'], en: ['Honest evaluation', 'WAPE and bias against a baseline.'] },
            ].map((f) => (
              <GlassCard key={f.icon} hover className="p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-[18px]" aria-hidden="true">{f.icon}</span>
                <h3 className="mt-3 text-[14px] font-semibold">{lang === 'bn' ? f.bn[0] : f.en[0]}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">{lang === 'bn' ? f.bn[1] : f.en[1]}</p>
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
                    {lang === 'bn' ? 'মডেল' : 'Model'}: {sample.metric?.model ?? '—'} · {lang === 'bn' ? 'ডেটা' : 'Data'}: {dataset ? `${formatDate(dataset.meta.history_start, lang)} – ${formatDate(dataset.meta.history_end, lang)}` : '—'}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:w-[320px]">
                  <MiniStat label={lang === 'bn' ? 'অর্ডার' : 'Order'} value={number(sample.rec.reorder_qty, lang)} />
                  <MiniStat label={lang === 'bn' ? 'দিন' : 'Days'} value={number(Math.round(sample.rec.days_of_cover), lang)} />
                  <MiniStat label={t('mar.lostSales')} value={taka(sample.rec.lost_sales_exposure, lang)} />
                </div>
              </div>
            </GlassCard>
          </section>
        ) : null}

        {/* Transparency */}
        <section id="transparency" className="py-8">
          <h2 className="text-[22px] font-semibold tracking-tight">{t('land.transparency')}</h2>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-[var(--muted)]">
            {lang === 'bn'
              ? 'এই সংখ্যাগুলো মডেল মেট্রিক থেকে আসে, হাতে লেখা নয়। ডেমো ডেটা সিন্থেটিক — এটা পাইপলাইনের প্রমাণ, বাস্তব নির্ভুলতার দাবি নয়।'
              : 'These numbers come from model metrics, not hand-written. The demo data is synthetic — proof of the pipeline, not a claim of real accuracy.'}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <GlassCard className="p-5">
              <p className="text-[11px] text-[var(--muted)]">{lang === 'bn' ? 'গড় WAPE' : 'Average WAPE'}</p>
              <p className="num mt-1 text-[26px] font-semibold">{avgWape !== null ? `${number(avgWape, lang, 1)}%` : '—'}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <p className="text-[11px] text-[var(--muted)]">{lang === 'bn' ? 'বেসলাইন WAPE' : 'Baseline WAPE'}</p>
              <p className="num mt-1 text-[26px] font-semibold text-[var(--muted)]">{avgBase !== null ? `${number(avgBase, lang, 1)}%` : '—'}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <p className="text-[11px] text-[var(--muted)]">{lang === 'bn' ? 'বেসলাইনের চেয়ে ভালো' : 'Better than baseline'}</p>
              <p className="num mt-1 text-[26px] font-semibold text-[var(--ok)]">{metrics.length ? `${number(better, lang)}/${number(metrics.length, lang)}` : '—'}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <p className="text-[11px] text-[var(--muted)]">{lang === 'bn' ? 'ডেটা' : 'Data'}</p>
              <p className="num mt-1 text-[26px] font-semibold">{dataset ? `${number(dataset.meta.history_days, lang)} ${lang === 'bn' ? 'দিন' : 'days'}` : '—'}</p>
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
                <p className="mt-1 text-[12.5px] text-[var(--muted)]">{lang === 'bn' ? '৬০ সেকেন্ডে ডেমো ডেটা দিয়ে প্রথম পরামর্শ দেখুন।' : 'See your first advice in 60 seconds with demo data.'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to="/app" onClick={start} className="btn btn-primary">{t('land.seeDemo')} →</Link>
                <Link to="/store" className="btn btn-ghost">{t('common.openStore')}</Link>
              </div>
            </div>
          </GlassCard>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-[11px] text-[var(--muted)] sm:flex-row sm:px-6">
          <p>DemandIQ · {lang === 'bn' ? 'বাংলা প্রথম স্টক সিদ্ধান্ত' : 'Bangla-first stock decisions'}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/supershop" className="hover:text-white">Supershop</Link>
            <Link to="/online-seller" className="hover:text-white">Online seller</Link>
            <Link to="/small-business" className="hover:text-white">Small business</Link>
            <span>·</span>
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
