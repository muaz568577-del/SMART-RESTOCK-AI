import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertCircle, AlertTriangle, Archive, ArrowRight, Package, Snowflake, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useStoreData } from '../lib/hooks';
import { atRiskProducts, kpis, rowsOf, topProducts, totalSeries } from '../lib/derive';
import { compactTaka, coverDays, formatShortDate, number, taka } from '../lib/format';
import type { Lang } from '../types';
import type { TextKey } from '../i18n';
import { ClassBadge, CardSkeleton, EmptyState, ErrorState, GlassCard, KpiCard, SectionTitle, Segmented, StatusBadge } from '../components/ui';
import { AskAiPanel } from '../components/AskAiPanel';

const PRESETS: { id: string; key: TextKey }[] = [
  { id: 'order', key: 'overview.preset.order' },
  { id: 'risk', key: 'overview.preset.risk' },
  { id: 'dead', key: 'overview.preset.dead' },
];

type T = (key: TextKey, vars?: Record<string, string | number>) => string;

export default function Overview() {
  const { t, lang } = useApp();
  const { dataset, isLoading, error, refetch } = useStoreData();
  const [range, setRange] = useState<'7' | '14' | '30'>('14');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [asked, setAsked] = useState<string | null>('order');
  const [mode, setMode] = useState<'quick' | 'ask'>('quick');

  const rows = useMemo(() => (dataset ? rowsOf(dataset) : []), [dataset]);
  const stats = useMemo(() => (dataset ? kpis(dataset) : null), [dataset]);
  const risk = useMemo(() => (dataset ? atRiskProducts(dataset, 5) : []), [dataset]);
  const top = useMemo(() => (dataset ? topProducts(dataset, 4) : []), [dataset]);
  const points = useMemo(() => (dataset ? totalSeries(dataset, Number(range) as 7 | 14 | 30) : []), [dataset, range]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <CardSkeleton lines={1} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} lines={1} />
          ))}
        </div>
        <CardSkeleton lines={5} />
      </div>
    );
  }

  if (error) {
    return (
      <GlassCard>
        <ErrorState message={error.message} onRetry={refetch} />
      </GlassCard>
    );
  }

  if (!dataset || !stats) {
    return (
      <GlassCard>
        <EmptyState
          title={t('common.empty.noData')}
          action={
            <Link to="/app/upload" className="btn btn-primary btn-sm">
              {t('upload.title')}
            </Link>
          }
        />
      </GlassCard>
    );
  }

  const answer = buildAnswer(dataset, asked, lang, t);

  return (
    <div className="space-y-4 fade-up">
      {/* Decision banner */}
      <GlassCard className="overflow-hidden p-0">
        <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{ background: 'radial-gradient(70% 120% at 0% 0%, rgba(232,180,212,0.16), transparent 60%)' }}
            aria-hidden="true"
          />
          <div className="relative">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-2)]">{t('overview.title')}</p>
            <h1 className="mt-1.5 max-w-2xl text-[22px] font-semibold leading-snug tracking-tight sm:text-[26px]">
              {decisionLine(stats.urgent, stats.warn, lang, t)}
            </h1>
            <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-[var(--muted)]">
              {t('overview.subStats', {
                urgent: number(stats.urgent, lang),
                warn: number(stats.warn, lang),
                ok: number(stats.ok, lang),
                risk: taka(stats.moneyAtRisk, lang),
              })}
            </p>
          </div>
          <div className="relative flex shrink-0 flex-wrap gap-2">
            <Link to="/app/restock" className="btn btn-primary">
              {t('nav.restock')}
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link to="/app/money-at-risk" className="btn btn-ghost">
              {t('nav.moneyAtRisk')}
            </Link>
          </div>
        </div>
      </GlassCard>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          label={t('overview.kpiStock')}
          value={compactTaka(stats.stockValue, lang)}
          sub={`${number((dataset.products ?? []).length, lang)} ${t('upload.products')}`}
          icon={<Package size={16} strokeWidth={1.9} />}
        />
        <KpiCard
          label={t('overview.kpiRisk')}
          value={compactTaka(stats.moneyAtRisk, lang)}
          sub={t('overview.kpiRiskSub')}
          icon={<AlertTriangle size={16} strokeWidth={1.9} />}
          tone="danger"
        />
        <KpiCard
          label={t('overview.kpiStuck')}
          value={compactTaka(stats.stuckCash, lang)}
          sub={t('overview.kpiStuckSub')}
          icon={<Snowflake size={16} strokeWidth={1.9} />}
          tone="warn"
        />
        <KpiCard
          label={t('overview.kpiUrgent')}
          value={number(stats.urgent, lang)}
          sub={t('overview.kpiUrgentSub', { warn: number(stats.warn, lang) })}
          icon={<AlertCircle size={16} strokeWidth={1.9} />}
          tone="danger"
        />
      </div>

      {/* Risk + top products */}
      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <GlassCard className="p-4 sm:p-5">
          <SectionTitle
            title={t('overview.productsAtRisk')}
            hint={t('overview.riskHint')}
            right={
              <Link to="/app/restock" className="btn btn-ghost btn-sm">
                {t('overview.viewAll')}
              </Link>
            }
          />
          <div className="mt-3 space-y-2">
            {risk.length === 0 ? (
              <p className="py-6 text-center text-[12.5px] text-[var(--muted)]">{t('overview.noRisk')}</p>
            ) : (
              risk.map((row) => (
                <Link
                  key={row.product.id}
                  to="/app/restock"
                  className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 transition hover:border-white/20 hover:bg-white/[0.06]"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-white/5 text-[var(--muted)]" aria-hidden="true">
                    {row.rec.stock_class === 'dead' ? <Archive size={16} strokeWidth={1.8} /> : <Package size={16} strokeWidth={1.8} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{lang === 'bn' ? row.product.name_bn : row.product.name}</p>
                    <p className="text-[11.5px] text-[var(--muted)]">
                      {coverDays(row.rec.days_of_cover, row.rec.inputs_json?.dailyAvg ?? 0, lang)} · {t('overview.stockLabel')} {number(row.product.stock, lang)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="num text-[13px] font-semibold text-[#ffb3b1]">{taka(row.rec.lost_sales_exposure, lang)}</p>
                    <p className="text-[10.5px] text-[var(--muted)]">{t('overview.atRisk')}</p>
                  </div>
                  <StatusBadge status={row.rec.status} />
                </Link>
              ))
            )}
          </div>
        </GlassCard>

        <GlassCard className="p-4 sm:p-5">
          <SectionTitle title={t('overview.topProducts')} hint={t('overview.topHint')} />
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {top.map((row) => (
              <div key={row.product.id} className="glass-soft p-3">
                <div className="flex items-start justify-between gap-1">
                  <p className="line-clamp-2 text-[12.5px] font-medium leading-snug">{lang === 'bn' ? row.product.name_bn : row.product.name}</p>
                  <ClassBadge cls={row.rec.stock_class} />
                </div>
                <p className="num mt-3 text-[20px] font-semibold leading-none">{number(row.product.stock, lang)}</p>
                <p className="mt-1 text-[11px] text-[var(--muted)]">
                  {lang === 'bn' ? row.product.unit_bn : row.product.unit} · {coverDays(row.rec.days_of_cover, row.rec.inputs_json?.dailyAvg ?? 0, lang)}
                </p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Sales vs forecast */}
      <GlassCard className="p-4 sm:p-5">
        <SectionTitle
          title={t('overview.salesVsForecast')}
          hint={t('overview.salesHint')}
          right={
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label={t('common.days7')}
                value={range}
                onChange={setRange}
                options={[
                  { value: '7', label: t('common.days7') },
                  { value: '14', label: t('common.days14') },
                  { value: '30', label: t('common.days30') },
                ]}
              />
              <button type="button" className="chip" onClick={() => setView(view === 'chart' ? 'table' : 'chart')}>
                {view === 'chart' ? t('common.viewTable') : t('common.viewChart')}
              </button>
            </div>
          }
        />
        {view === 'chart' ? (
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => formatShortDate(d, lang)}
                  stroke="rgba(255,255,255,0.28)"
                  tick={{ fontSize: 10.5, fill: 'var(--muted)' }}
                  tickLine={false}
                  minTickGap={18}
                />
                <YAxis stroke="rgba(255,255,255,0.2)" tick={{ fontSize: 10.5, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip lang={lang} />} />
                <Line type="monotone" dataKey="actual" name={t('fc.actual')} stroke="#E8B4D4" strokeWidth={2.2} dot={false} connectNulls isAnimationActive={false} />
                <Line type="monotone" dataKey="forecast" name={t('fc.forecast')} stroke="#3DD68C" strokeWidth={2} strokeDasharray="6 5" dot={false} connectNulls isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-[var(--muted)]">
              <Legend color="#E8B4D4" label={t('fc.actual')} />
              <Legend color="#3DD68C" label={t('fc.forecast')} dashed />
              <span>{t('overview.wholeShop')}</span>
            </div>
          </div>
        ) : (
          <div className="scroll-x mt-3 max-h-[280px] overflow-y-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('common.date')}</th>
                  <th className="text-right">{t('fc.actual')}</th>
                  <th className="text-right">{t('fc.forecast')}</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.date}>
                    <td>{formatShortDate(p.date, lang)}</td>
                    <td className="num text-right">{p.actual !== undefined ? number(p.actual, lang) : '—'}</td>
                    <td className="num text-right">{p.forecast !== undefined ? number(p.forecast, lang) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Ask bar: template chips stay on top, Ask AI is a separate tab */}
      <GlassCard className="p-4 sm:p-5">
        <SectionTitle
          title={t('overview.askTitle')}
          hint={t('overview.askHint')}
          right={
            <Segmented
              label={t('ai.tabsLabel')}
              value={mode}
              onChange={setMode}
              options={[
                { value: 'quick', label: t('ai.tabQuick') },
                { value: 'ask', label: t('ai.tabAsk') },
              ]}
            />
          }
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="chip"
              data-active={mode === 'quick' && asked === p.id}
              onClick={() => {
                setMode('quick');
                setAsked(p.id);
              }}
            >
              {t(p.key)}
            </button>
          ))}
        </div>
        {mode === 'quick' ? (
          <div className="glass-soft mt-3 p-4">
            <p className="text-[13px] leading-relaxed">
              <Sparkles size={14} strokeWidth={1.9} className="mr-1.5 inline align-[-2px] text-[var(--accent-2)]" aria-hidden="true" />
              {answer}
            </p>
            <p className="mt-2 text-[11px] text-[var(--muted)]">{t('overview.answerNote', { n: number(rows.length, lang) })}</p>
          </div>
        ) : (
          <AskAiPanel dataset={dataset} />
        )}
      </GlassCard>
    </div>
  );
}

function decisionLine(urgent: number, warn: number, lang: Lang, t: T): string {
  if (urgent > 0) return t('overview.decision.urgent', { n: number(urgent, lang) });
  if (warn > 0) return t('overview.decision.warn', { n: number(warn, lang) });
  return t('overview.clean');
}

function buildAnswer(dataset: ReturnType<typeof useStoreData>['dataset'], asked: string | null, lang: Lang, t: T): string {
  if (!dataset) return '—';
  const rows = rowsOf(dataset);
  if (asked === 'risk') {
    const top = [...rows].sort((a, b) => b.rec.lost_sales_exposure - a.rec.lost_sales_exposure)[0];
    if (!top) return t('overview.ans.noData');
    return t('overview.ans.risk', {
      name: lang === 'bn' ? top.product.name_bn : top.product.name,
      amount: taka(top.rec.lost_sales_exposure, lang),
      qty: number(top.rec.reorder_qty, lang),
      unit: lang === 'bn' ? top.product.unit_bn : top.product.unit,
    });
  }
  if (asked === 'dead') {
    const dead = rows.filter((r) => r.rec.stock_class === 'dead');
    if (!dead.length) return t('overview.ans.noDead');
    const first = dead[0];
    return t('overview.ans.dead', {
      n: number(dead.length, lang),
      names: dead.map((d) => (lang === 'bn' ? d.product.name_bn : d.product.name)).slice(0, 3).join(', '),
      first: lang === 'bn' ? first.product.name_bn : first.product.name,
      amount: taka(first.rec.excess_cash, lang),
    });
  }
  const urgent = rows.filter((r) => r.rec.status === 'urgent').sort((a, b) => b.rec.lost_sales_exposure - a.rec.lost_sales_exposure);
  if (!urgent.length) return t('overview.ans.noUrgent');
  const list = urgent
    .slice(0, 3)
    .map((r) => `${lang === 'bn' ? r.product.name_bn : r.product.name} ${number(r.rec.reorder_qty, lang)} ${lang === 'bn' ? r.product.unit_bn : r.product.unit}`);
  return t('overview.ans.order', { list: list.join(', ') });
}

function Legend({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-[2px] w-5 rounded"
        style={{ background: dashed ? `repeating-linear-gradient(90deg, ${color} 0 5px, transparent 5px 9px)` : color }}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

export function ChartTooltip({
  active,
  payload,
  label,
  lang,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string; dataKey?: string }>;
  label?: string;
  lang: Lang;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#160f15]/95 px-3 py-2 text-[11.5px] shadow-xl backdrop-blur">
      <p className="mb-1 font-medium text-[var(--muted)]">{label ? formatShortDate(String(label), lang) : ''}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 tabular-nums">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.color }} aria-hidden="true" />
          {p.name}: {typeof p.value === 'number' ? number(p.value, lang, 1) : '—'}
        </p>
      ))}
    </div>
  );
}
