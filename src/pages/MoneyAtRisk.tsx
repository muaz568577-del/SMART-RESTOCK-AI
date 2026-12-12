import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { useStoreData } from '../lib/hooks';
import { kpis, rowsOf } from '../lib/derive';
import { compactTaka, number, taka } from '../lib/format';
import { CardSkeleton, ClassBadge, EmptyState, ErrorState, GlassCard, PageHeader, SectionTitle, StatusBadge } from '../components/ui';
import { ChartTooltip } from './Overview';

export default function MoneyAtRisk() {
  const { t, lang } = useApp();
  const { dataset, isLoading, error, refetch } = useStoreData();

  const rows = useMemo(() => (dataset ? [...rowsOf(dataset)].sort((a, b) => b.rec.lost_sales_exposure - a.rec.lost_sales_exposure) : []), [dataset]);
  const stats = useMemo(() => (dataset ? kpis(dataset) : null), [dataset]);
  const top10 = rows.slice(0, 10).map((r) => ({
    name: lang === 'bn' ? r.product.name_bn.slice(0, 12) : r.product.name.slice(0, 14),
    value: Math.round(r.rec.lost_sales_exposure),
    status: r.rec.status,
  }));

  if (isLoading) return <div className="space-y-4"><CardSkeleton lines={6} /></div>;
  if (error) return <GlassCard><ErrorState message={error.message} onRetry={refetch} /></GlassCard>;
  if (!dataset || !stats) return <GlassCard><EmptyState title={t('common.empty.noData')} /></GlassCard>;

  const marginAvg = dataset.products.length
    ? dataset.products.reduce((s, p) => s + (p.price > 0 ? (p.price - p.cost) / p.price : 0), 0) / dataset.products.length
    : 0;

  return (
    <div className="space-y-4 fade-up">
      <PageHeader
        title={t('mar.title')}
        subtitle={t('mar.subtitle')}
        actions={
          <Link to="/app/restock" className="btn btn-primary btn-sm">
            {t('restock.copy')}
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <MoneyCard label={t('mar.lostSales')} value={taka(stats.moneyAtRisk, lang)} caption={lang === 'bn' ? '১৪ দিনের বিক্রি ঝুঁকিতে' : 'Sales at risk over 14 days'} tone="danger" />
        <MoneyCard label={t('mar.lostProfit')} value={taka(stats.lostMargin, lang)} caption={lang === 'bn' ? 'মার্জিন হারাতে পারেন' : 'Margin you may lose'} tone="warn" />
        <MoneyCard label={t('mar.stuckCash')} value={taka(stats.stuckCash, lang)} caption={lang === 'bn' ? '৩০ দিনের বেশি স্টকে' : 'Over 30 days of cover'} tone="info" />
      </div>

      <GlassCard className="p-4 sm:p-5">
        <SectionTitle
          title={t('mar.top10')}
          hint={lang === 'bn' ? 'বিক্রি হারানোর টাকা অনুযায়ী (৳)' : 'By lost sales value (৳)'}
        />
        <div className="mt-3 h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={top10} margin={{ top: 8, right: 8, left: -14, bottom: 6 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 9.5, fill: 'var(--muted)' }} tickLine={false} interval={0} angle={-18} textAnchor="end" height={54} />
              <YAxis stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 10, fill: 'var(--muted)' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} content={<ChartTooltip lang={lang} />} />
              <Bar dataKey="value" name={t('mar.lostSales')} radius={[6, 6, 0, 0]}>
                {top10.map((entry, i) => (
                  <Cell key={i} fill={entry.status === 'urgent' ? '#F0524F' : entry.status === 'warn' ? '#F5B83D' : '#C58BB0'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <GlassCard className="p-4 sm:p-5">
          <SectionTitle title={t('overview.productsAtRisk')} hint={lang === 'bn' ? 'সব পণ্য, টাকার ঝুঁকি অনুযায়ী' : 'Every product, by money at risk'} />
          <div className="scroll-x mt-3 max-h-[420px] overflow-y-auto rounded-xl border border-white/[0.07]">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('common.product')}</th>
                  <th className="text-right">{t('mar.lostSales')}</th>
                  <th className="text-right">{t('mar.lostProfit')}</th>
                  <th className="text-right">{t('mar.stuckCash')}</th>
                  <th>{t('restock.status')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.product.id}>
                    <td>
                      <p className="font-medium">{lang === 'bn' ? r.product.name_bn : r.product.name}</p>
                      <p className="text-[11px] text-[var(--muted)]">
                        {lang === 'bn' ? r.product.category_bn : r.product.category} · {taka(r.product.price, lang)}
                      </p>
                    </td>
                    <td className="num text-right font-semibold text-[#ffb3b1]">{taka(r.rec.lost_sales_exposure, lang)}</td>
                    <td className="num text-right">{taka(r.rec.lost_margin, lang)}</td>
                    <td className="num text-right">{taka(r.rec.excess_cash, lang)}</td>
                    <td>{r.rec.stock_class === 'dead' || r.rec.stock_class === 'slow' ? <ClassBadge cls={r.rec.stock_class} /> : <StatusBadge status={r.rec.status} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>

        <GlassCard className="h-fit p-4 sm:p-5">
          <SectionTitle title={t('mar.assumptions')} hint={lang === 'bn' ? 'সব সংখ্যা ব্যাকএন্ডের ইনপুট থেকে' : 'Values come from the backend inputs'} />
          <div className="mt-3 space-y-3 text-[12.5px]">
            <Assumption label={t('mar.horizon')} value={lang === 'bn' ? '১৪ দিন' : '14 days'} />
            <Assumption label={lang === 'bn' ? 'কভার উইন্ডো' : 'Cover window'} value={lang === 'bn' ? '৩০ দিন' : '30 days'} />
            <Assumption label={t('mar.serviceLevel')} value={`${number(95, lang)}%`} />
            <Assumption label={t('mar.margin')} value={`${number(marginAvg * 100, lang, 1)}%`} />
            <Assumption label={lang === 'bn' ? 'ঝুঁকিতে ইউনিট' : 'Units short'} value={number(dataset.recommendations.reduce((s, r) => s + r.shortage_units, 0), lang)} />
            <div className="glass-soft p-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
              {lang === 'bn'
                ? '“বিক্রি ঝুঁকিতে” হলো আয়, আর “আটকে থাকা টাকা” হলো স্টকে বাঁধা খরচ। এ দুটো আলাদা, তাই যোগ করা হয়নি।'
                : '“Sales at risk” is revenue; “stuck cash” is cost tied in stock. They are different things, so we do not add them.'}
            </div>
            <p className="text-[11px] text-[var(--muted)]">
              {lang === 'bn' ? `পণ্য: ${number(dataset.products.length, lang)} · দিন: ${number(dataset.meta.history_days, lang)}` : `Products: ${number(dataset.products.length, lang)} · Days: ${number(dataset.meta.history_days, lang)}`}
            </p>
            <p className="text-[11px] text-[var(--muted)]">{lang === 'bn' ? 'মোট স্টক মূল্য' : 'Total stock value'}: {compactTaka(stats.stockValue, lang)}</p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function MoneyCard({ label, value, caption, tone }: { label: string; value: string; caption: string; tone: 'danger' | 'warn' | 'info' }) {
  const color = tone === 'danger' ? 'var(--danger)' : tone === 'warn' ? 'var(--warn)' : 'var(--accent-2)';
  return (
    <GlassCard hover className="relative overflow-hidden p-5">
      <div className="absolute inset-x-0 top-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }} aria-hidden="true" />
      <p className="text-[12px] font-medium text-[var(--muted)]">{label}</p>
      <p className="num mt-2 text-[26px] font-semibold leading-none tracking-tight sm:text-[30px]" style={{ color }}>
        {value}
      </p>
      <p className="mt-2 text-[11.5px] text-[var(--muted)]">{caption}</p>
    </GlassCard>
  );
}

function Assumption({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-white/[0.06] pb-2">
      <span className="text-[var(--muted)]">{label}</span>
      <span className="num font-semibold">{value}</span>
    </div>
  );
}
