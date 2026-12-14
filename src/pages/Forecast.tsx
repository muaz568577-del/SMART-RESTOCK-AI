import { useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useStoreData } from '../lib/hooks';
import { productSeries, rowsOf } from '../lib/derive';
import { formatShortDate, number, percent } from '../lib/format';
import { CardSkeleton, EmptyState, ErrorState, GlassCard, PageHeader, SectionTitle } from '../components/ui';
import { ChartTooltip } from './Overview';

export default function Forecast() {
  const { t, lang } = useApp();
  const { dataset, isLoading, error, refetch } = useStoreData();
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const rows = useMemo(() => (dataset ? rowsOf(dataset) : []), [dataset]);
  const current = rows.find((r) => r.product.id === selected) ?? rows[0] ?? null;

  const points = useMemo(() => {
    if (!dataset || !current) return [];
    return productSeries(dataset, current.product.id).map((p) => {
      const isForecast = p.forecast !== undefined;
      return {
        ...p,
        // Stacked areas need a value on every row, otherwise the band breaks into teeth.
        lower: isForecast ? p.lower ?? p.forecast : p.actual,
        band: isForecast && p.upper !== undefined && p.lower !== undefined ? Math.max(0, p.upper - p.lower) : 0,
      };
    });
  }, [dataset, current]);

  if (isLoading) return <div className="space-y-4"><CardSkeleton lines={7} /></div>;
  if (error) return <GlassCard><ErrorState message={error.message} onRetry={refetch} /></GlassCard>;
  if (!dataset || !current) return <GlassCard><EmptyState title={t('common.empty.noData')} /></GlassCard>;

  const metric = current.metric;
  const improvement = metric && metric.wape !== null && metric.baseline_wape !== null && metric.baseline_wape > 0
    ? ((metric.baseline_wape - metric.wape) / metric.baseline_wape) * 100
    : null;
  const baselineWins = improvement !== null && improvement < 0;
  const insufficient = (dataset.meta?.history_days ?? 0) < 56;
  const filtered = rows.filter((r) => (lang === 'bn' ? r.product.name_bn : r.product.name).toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4 fade-up">
      <PageHeader title={t('fc.title')} subtitle={t('fc.subtitle')} />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <GlassCard className="p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">{t('fc.pick')}</p>
              <p className="text-[15px] font-semibold">{lang === 'bn' ? current.product.name_bn : current.product.name}</p>
            </div>
            <div className="flex items-center gap-2">
              <input className="input h-9 min-h-0 w-36 py-1 text-[12.5px]" placeholder={t('fc.search')} value={search} onChange={(e) => setSearch(e.target.value)} />
              <select
                className="select h-9 min-h-0 w-44 py-1 text-[12.5px]"
                value={current.product.id}
                onChange={(e) => setSelected(e.target.value)}
                aria-label={t('fc.pick')}
              >
                {filtered.map((r) => (
                  <option key={r.product.id} value={r.product.id}>
                    {lang === 'bn' ? r.product.name_bn : r.product.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {insufficient ? (
            <div className="mt-6 rounded-xl border border-[rgba(245,184,61,0.3)] bg-[rgba(245,184,61,0.08)] p-4 text-[12.5px]">{t('fc.insufficient')}</div>
          ) : (
            <>
              <div className="mt-3 h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={points} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={(d: string) => formatShortDate(d, lang)} stroke="rgba(255,255,255,0.25)" tick={{ fontSize: 10, fill: 'var(--muted)' }} tickLine={false} minTickGap={22} />
                    <YAxis stroke="rgba(255,255,255,0.18)" tick={{ fontSize: 10, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTooltip lang={lang} />} />
                    <ReferenceLine x={dataset.meta.history_end} stroke="rgba(232,180,212,0.35)" strokeDasharray="3 6" />
                    <Area type="monotone" dataKey="lower" stackId="band" stroke="none" fill="transparent" isAnimationActive={false} />
                    <Area type="monotone" dataKey="band" stackId="band" stroke="none" fill="rgba(61,214,140,0.16)" isAnimationActive={false} />
                    <Line type="monotone" dataKey="actual" name={t('fc.actual')} stroke="#E8B4D4" strokeWidth={2.2} dot={false} connectNulls isAnimationActive={false} />
                    <Line type="monotone" dataKey="forecast" name={t('fc.forecast')} stroke="#3DD68C" strokeWidth={2} strokeDasharray="6 5" dot={false} connectNulls isAnimationActive={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-[var(--muted)]">
                <Legend color="#E8B4D4" label={t('fc.actual')} />
                <Legend color="#3DD68C" label={t('fc.forecast')} dashed />
                <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-3.5 rounded-sm bg-[rgba(61,214,140,0.25)]" aria-hidden="true" />{t('fc.band')}</span>
              </div>
            </>
          )}
        </GlassCard>

        <GlassCard className="h-fit p-4 sm:p-5">
          <SectionTitle title={t('fc.model')} hint={t('fc.modelHint')} />
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <Stat label={t('fc.wape')} value={metric?.wape !== null && metric?.wape !== undefined ? `${number(metric.wape, lang, 1)}%` : '—'} tone="accent" />
            <Stat label={t('fc.bias')} value={metric?.bias !== null && metric?.bias !== undefined ? percent(metric.bias, lang, 1) : '—'} />
            <Stat label={t('fc.baseline')} value={metric?.baseline_wape !== null && metric?.baseline_wape !== undefined ? `${number(metric.baseline_wape, lang, 1)}%` : '—'} />
            <Stat label={t('fc.improvement')} value={improvement !== null ? percent(improvement, lang, 1) : '—'} tone={improvement !== null && improvement > 0 ? 'ok' : 'warn'} />
          </div>
          <div className="mt-3 space-y-2 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--muted)]">{t('fc.model')}</span>
              <span className="tag tag-accent">{metric?.model ?? current.rec.inputs_json?.model ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--muted)]">{t('fc.folds')}</span>
              <span className="num font-medium">{number(metric?.n_folds ?? 0, lang)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--muted)]">{t('fc.daysData')}</span>
              <span className="num font-medium">{number(dataset.meta?.history_days ?? 0, lang)}</span>
            </div>
          </div>
          {baselineWins ? (
            <div className="mt-3 rounded-xl border border-[rgba(245,184,61,0.35)] bg-[rgba(245,184,61,0.1)] p-3 text-[12px] leading-relaxed">
              <AlertTriangle size={13} strokeWidth={2} className="mr-1 inline align-[-2px] text-[var(--warn)]" aria-hidden="true" />
              {t('fc.baselineWins')}
            </div>
          ) : improvement !== null ? (
            <div className="mt-3 rounded-xl border border-[rgba(61,214,140,0.3)] bg-[rgba(61,214,140,0.08)] p-3 text-[12px] leading-relaxed">
              <CheckCircle2 size={13} strokeWidth={2} className="mr-1 inline align-[-2px] text-[var(--ok)]" aria-hidden="true" />
              {t('fc.better')}: {percent(improvement, lang, 1)}
            </div>
          ) : null}
          {insufficient ? <p className="mt-3 text-[11.5px] text-[var(--warn)]">{t('fc.insufficient')}</p> : null}
        </GlassCard>
      </div>

      <GlassCard className="p-4 sm:p-5">
        <SectionTitle title={t('fc.totalProducts')} hint={t('fc.productsHint')} />
        <div className="scroll-x mt-3 max-h-[380px] overflow-y-auto rounded-xl border border-white/[0.07]">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('common.product')}</th>
                <th>{t('fc.model')}</th>
                <th className="text-right">{t('fc.wape')}</th>
                <th className="text-right">{t('fc.baseline')}</th>
                <th className="text-right">{t('fc.improvement')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const m = r.metric;
                const imp = m && m.wape !== null && m.baseline_wape !== null && m.baseline_wape > 0 ? ((m.baseline_wape - m.wape) / m.baseline_wape) * 100 : null;
                return (
                  <tr key={r.product.id}>
                    <td className="font-medium">{lang === 'bn' ? r.product.name_bn : r.product.name}</td>
                    <td><span className="tag tag-neutral">{m?.model ?? '—'}</span></td>
                    <td className="num text-right">{m?.wape !== null && m?.wape !== undefined ? `${number(m.wape, lang, 1)}%` : '—'}</td>
                    <td className="num text-right">{m?.baseline_wape !== null && m?.baseline_wape !== undefined ? `${number(m.baseline_wape, lang, 1)}%` : '—'}</td>
                    <td className="num text-right" style={{ color: imp === null ? 'var(--muted)' : imp >= 0 ? 'var(--ok)' : 'var(--warn)' }}>
                      {imp !== null ? percent(imp, lang, 1) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}

function Stat({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'accent' | 'ok' | 'warn' }) {
  const color = tone === 'accent' ? 'var(--accent-2)' : tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : 'var(--text)';
  return (
    <div className="glass-soft p-3">
      <p className="text-[11px] text-[var(--muted)]">{label}</p>
      <p className="num mt-1 text-[18px] font-semibold leading-none" style={{ color }}>{value}</p>
    </div>
  );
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
