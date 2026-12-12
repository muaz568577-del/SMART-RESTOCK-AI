import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useStoreData } from '../lib/hooks';
import { orderListText, rowsOf, STATUS_ORDER } from '../lib/derive';
import { days, formatDate, number, taka } from '../lib/format';
import type { JoinedRow, RiskStatus } from '../types';
import { CardSkeleton, EmptyState, ErrorState, GlassCard, PageHeader, Segmented, StatusBadge } from '../components/ui';

type SortKey = 'risk' | 'stock';

export default function Restock() {
  const { t, lang } = useApp();
  const { dataset, isLoading, error, refetch } = useStoreData();
  const [filter, setFilter] = useState<RiskStatus | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('risk');
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [ordered, setOrdered] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('demandiq.ordered') ?? '[]') as string[]);
    } catch {
      return new Set();
    }
  });

  const rows = useMemo(() => {
    if (!dataset) return [];
    const all = rowsOf(dataset);
    const filtered = filter === 'all' ? all : all.filter((r) => r.rec.status === filter);
    return filtered.sort((a, b) =>
      sort === 'risk'
        ? STATUS_ORDER[a.rec.status] - STATUS_ORDER[b.rec.status] || b.rec.lost_sales_exposure - a.rec.lost_sales_exposure
        : a.product.stock - b.product.stock,
    );
  }, [dataset, filter, sort]);

  if (isLoading) return <div className="space-y-4"><CardSkeleton lines={8} /></div>;
  if (error) return <GlassCard><ErrorState message={error.message} onRetry={refetch} /></GlassCard>;
  if (!dataset) return <GlassCard><EmptyState title={t('common.empty.noData')} /></GlassCard>;

  const toggleOrdered = (id: string) => {
    setOrdered((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem('demandiq.ordered', JSON.stringify([...next]));
      return next;
    });
  };

  const copyList = async () => {
    const text = orderListText(dataset, lang);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const exportCsv = () => {
    const header = lang === 'bn'
      ? ['পণ্য', 'স্টক', 'দিন', 'কখন অর্ডার', 'পরিমাণ', 'অবস্থা']
      : ['Product', 'Stock', 'Days', 'Order by', 'Qty', 'Status'];
    const lines = rows.map((r) => [
      lang === 'bn' ? r.product.name_bn : r.product.name,
      r.product.stock,
      r.rec.days_of_cover.toFixed(1),
      r.rec.reorder_by,
      r.rec.reorder_qty,
      r.rec.status,
    ]);
    const csv = [header, ...lines].map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demandiq-restock-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 fade-up">
      <PageHeader
        title={t('restock.title')}
        subtitle={t('restock.subtitle')}
        actions={
          <>
            <button className="btn btn-ghost btn-sm" onClick={exportCsv}>
              ⤓ {t('restock.export')}
            </button>
            <button className="btn btn-primary btn-sm" onClick={copyList}>
              {copied ? `✓ ${t('restock.copied')}` : `⧉ ${t('restock.copy')}`}
            </button>
          </>
        }
      />

      <GlassCard className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            label={t('restock.status')}
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `${t('restock.filterAll')} (${dataset.recommendations.length})` },
              { value: 'urgent', label: `🔴 ${t('status.urgent')} (${dataset.summary.urgent})` },
              { value: 'warn', label: `🟡 ${t('status.warn')} (${dataset.summary.warn})` },
              { value: 'ok', label: `🟢 ${t('status.ok')} (${dataset.summary.ok})` },
            ]}
          />
          <div className="flex items-center gap-2">
            <span className="text-[11.5px] text-[var(--muted)]">{t('restock.sort')}</span>
            <select className="select w-auto py-1 text-[12.5px]" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label={t('restock.sort')}>
              <option value="risk">{t('restock.sortRisk')}</option>
              <option value="stock">{t('restock.sortStock')}</option>
            </select>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState title={t('restock.empty')} />
        ) : (
          <div className="scroll-x mt-3 max-h-[70vh] overflow-y-auto rounded-xl border border-white/[0.07]">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('restock.product')}</th>
                  <th className="text-right">{t('restock.stock')}</th>
                  <th className="text-right">{t('restock.daysLeft')}</th>
                  <th>{t('restock.orderBy')}</th>
                  <th className="text-right">{t('restock.qty')}</th>
                  <th>{t('restock.status')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <Row
                    key={row.product.id}
                    row={row}
                    open={open === row.product.id}
                    onToggle={() => setOpen(open === row.product.id ? null : row.product.id)}
                    ordered={ordered.has(row.product.id)}
                    onOrdered={() => toggleOrdered(row.product.id)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

function Row({
  row,
  open,
  onToggle,
  ordered,
  onOrdered,
}: {
  row: JoinedRow;
  open: boolean;
  onToggle: () => void;
  ordered: boolean;
  onOrdered: () => void;
}) {
  const { t, lang } = useApp();
  const { product, rec } = row;
  const inp = rec.inputs_json;
  const byToday = rec.reorder_by <= (row.forecast?.dates[0] ?? rec.reorder_by);

  return (
    <>
      <tr className={`cursor-pointer ${open ? 'bg-white/[0.05]' : ''}`} onClick={onToggle} aria-expanded={open}>
        <td>
          <div className="flex items-center gap-2">
            <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${rec.status === 'urgent' ? 'bg-[var(--danger)]' : rec.status === 'warn' ? 'bg-[var(--warn)]' : 'bg-[var(--ok)]'}`} aria-hidden="true" />
            <div>
              <p className="font-medium">{lang === 'bn' ? product.name_bn : product.name}</p>
              <p className="text-[11px] text-[var(--muted)]">
                {product.sku} · {taka(product.price, lang)} / {lang === 'bn' ? product.unit_bn : product.unit}
              </p>
            </div>
          </div>
        </td>
        <td className="num text-right">{number(product.stock, lang)}</td>
        <td className="num text-right">{days(rec.days_of_cover, lang)}</td>
        <td className="whitespace-nowrap text-[12.5px]">{byToday ? t('restock.today') : formatDate(rec.reorder_by, lang)}</td>
        <td className="num text-right font-semibold">
          {number(rec.reorder_qty, lang)} <span className="text-[11px] font-normal text-[var(--muted)]">{lang === 'bn' ? product.unit_bn : product.unit}</span>
        </td>
        <td>
          <StatusBadge status={rec.status} />
          {ordered ? <span className="tag tag-ok ml-1">✓</span> : null}
        </td>
        <td className="text-right">
          <span className={`inline-block text-[11px] text-[var(--accent-2)] transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true">
            ▸
          </span>
        </td>
      </tr>
      {open ? (
        <tr>
          <td colSpan={7} className="bg-[rgba(255,255,255,0.03)]">
            <div className="grid gap-4 p-1 sm:grid-cols-[1.4fr_1fr]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-2)]">{t('restock.why')}</p>
                <p className="mt-1.5 text-[13px] leading-relaxed">{lang === 'bn' ? rec.reason_bn : rec.reason_en}</p>
                <p className="mt-3 text-[11px] text-[var(--muted)]">
                  {lang === 'bn'
                    ? `মডেল: ${inp.model} · গড় দৈনিক চাহিদা ${number(inp.dailyAvg, lang, 1)} · ${inp.history_days} দিনের ইতিহাস`
                    : `Model: ${inp.model} · average daily demand ${number(inp.dailyAvg, lang, 1)} · ${inp.history_days} days of history`}
                </p>
                <button
                  className={`btn btn-sm mt-3 ${ordered ? 'btn-ghost' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOrdered();
                  }}
                  aria-pressed={ordered}
                >
                  {ordered ? `✓ ${t('restock.ordered')}` : t('restock.ordered')}
                </button>
              </div>
              <div className="glass-soft p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{t('restock.formula')}</p>
                <ul className="space-y-1.5 text-[12px]">
                  <Step label={lang === 'bn' ? 'গড় দৈনিক চাহিদা' : 'Daily demand'} value={`${number(inp.dailyAvg, lang, 1)} / ${lang === 'bn' ? 'দিন' : 'day'}`} />
                  <Step label={lang === 'bn' ? 'লিড টাইম' : 'Lead time'} value={`${number(inp.leadTimeDays, lang)} ${lang === 'bn' ? 'দিন' : 'days'}`} />
                  <Step label={lang === 'bn' ? 'রিভিউ উইন্ডো' : 'Review window'} value={`${number(inp.reviewDays, lang)} ${lang === 'bn' ? 'দিন' : 'days'}`} />
                  <Step label={lang === 'bn' ? 'সেফটি স্টক' : 'Safety stock'} value={number(inp.safetyStock ?? 0, lang, 1)} />
                  <Step label={lang === 'bn' ? 'টার্গেট স্টক' : 'Target stock'} value={number(inp.targetStock ?? 0, lang, 1)} />
                  <Step label={lang === 'bn' ? 'বর্তমান স্টক' : 'On hand'} value={number(inp.onHand, lang)} />
                  <div className="hairline mt-2 pt-2">
                    <Step label={lang === 'bn' ? 'তাই অর্ডার' : 'So order'} value={`${number(rec.reorder_qty, lang)} ${lang === 'bn' ? product.unit_bn : product.unit}`} strong />
                  </div>
                </ul>
              </div>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}

function Step({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <li className="flex items-baseline justify-between gap-3">
      <span className="text-[var(--muted)]">{label}</span>
      <span className={`num ${strong ? 'text-[13px] font-semibold text-[var(--accent-2)]' : 'font-medium'}`}>{value}</span>
    </li>
  );
}
