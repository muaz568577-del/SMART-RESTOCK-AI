import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useStoreData } from '../lib/hooks';
import { rowsOf } from '../lib/derive';
import { CLASS_ICON, STOCK_CLASS_ORDER, classRuleText } from '../lib/stockRules';
import { days, number, taka } from '../lib/format';
import type { StockClass } from '../types';
import { CardSkeleton, EmptyState, ErrorState, GlassCard, InfoDot, PageHeader } from '../components/ui';

export default function StockHealth() {
  const { t, lang } = useApp();
  const { dataset, isLoading, error, refetch } = useStoreData();

  const groups = useMemo(() => {
    const rows = dataset ? rowsOf(dataset) : [];
    return STOCK_CLASS_ORDER.map((cls) => ({ cls, rows: rows.filter((r) => r.rec.stock_class === cls) }));
  }, [dataset]);

  if (isLoading) return <div className="space-y-4"><CardSkeleton lines={5} /></div>;
  if (error) return <GlassCard><ErrorState message={error.message} onRetry={refetch} /></GlassCard>;
  if (!dataset) return <GlassCard><EmptyState title={t('common.empty.noData')} /></GlassCard>;

  const total = dataset.products.length || 1;

  return (
    <div className="space-y-4 fade-up">
      <PageHeader title={t('stk.title')} subtitle={t('stk.subtitle')} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {groups.map(({ cls, rows }) => (
          <GlassCard key={cls} hover className="flex flex-col p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-[13px] font-semibold">
                  <span aria-hidden="true">{CLASS_ICON[cls]}</span>
                  {t(`class.${cls}`)}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                  {number(rows.length, lang)} {lang === 'bn' ? 'টি পণ্য' : 'products'} · {number((rows.length / total) * 100, lang)}%
                </p>
              </div>
              <InfoDot text={classRuleText(cls, lang)} label={t('stk.rule')} />
            </div>
            <div className="mt-3 flex-1 space-y-2">
              {rows.length === 0 ? (
                <p className="py-4 text-[11.5px] text-[var(--muted)]">{t('stk.noItems')}</p>
              ) : (
                rows.slice(0, 6).map((r) => (
                  <div key={r.product.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12px]">{lang === 'bn' ? r.product.name_bn : r.product.name}</p>
                      <p className="text-[10.5px] text-[var(--muted)]">
                        {number(r.product.stock, lang)} {lang === 'bn' ? r.product.unit_bn : r.product.unit} · {days(r.rec.days_of_cover, lang)}
                      </p>
                    </div>
                    {cls === 'slow' || cls === 'dead' ? (
                      <span className="tag tag-warn shrink-0">{taka(r.rec.excess_cash, lang)}</span>
                    ) : (
                      <span className="tag tag-neutral shrink-0">
                        {number(Math.round(r.rec.days_of_cover), lang)} {lang === 'bn' ? 'দিন' : 'd'}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
            {cls === 'slow' || cls === 'dead' ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="tag tag-neutral">{t('stk.discount')}</span>
                <span className="tag tag-neutral">{t('stk.pause')}</span>
              </div>
            ) : null}
          </GlassCard>
        ))}
      </div>

      <GlassCard className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold">{lang === 'bn' ? 'অচল ও ধীর পণ্যের তালিকা' : 'Dead and slow products'}</h2>
            <p className="mt-0.5 text-[12px] text-[var(--muted)]">
              {lang === 'bn' ? 'এগুলোতে টাকা আটকে আছে। ছাড় দিন বা অর্ডার বন্ধ রাখুন।' : 'Cash is tied up here. Give a discount or pause reordering.'}
            </p>
          </div>
          <Link to="/app/money-at-risk" className="btn btn-ghost btn-sm">
            {t('nav.moneyAtRisk')}
          </Link>
        </div>
        <div className="scroll-x mt-3 rounded-xl border border-white/[0.07]">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('common.product')}</th>
                <th>{lang === 'bn' ? 'শ্রেণি' : 'Class'}</th>
                <th className="text-right">{t('restock.stock')}</th>
                <th className="text-right">{lang === 'bn' ? 'শেষ বিক্রি' : 'Last sale'}</th>
                <th className="text-right">{t('mar.stuckCash')}</th>
                <th>{lang === 'bn' ? 'পরামর্শ' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {[...groups.find((g) => g.cls === 'dead')!.rows, ...groups.find((g) => g.cls === 'slow')!.rows].map((r) => (
                <tr key={r.product.id}>
                  <td className="font-medium">{lang === 'bn' ? r.product.name_bn : r.product.name}</td>
                  <td><span className="tag tag-neutral">{t(`class.${r.rec.stock_class as StockClass}`)}</span></td>
                  <td className="num text-right">{number(r.product.stock, lang)}</td>
                  <td className="num text-right">{days(r.rec.last_sale_age, lang)}</td>
                  <td className="num text-right">{taka(r.rec.excess_cash, lang)}</td>
                  <td className="text-[12px] text-[var(--muted)]">{t('stk.discount')} · {t('stk.pause')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
