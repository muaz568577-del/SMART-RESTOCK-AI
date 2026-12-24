import type { Dataset, Lang } from '../types';
import { format } from '../i18n';
import { historyDates, rowsOf } from './derive';
import type { AiContext, AiKeyNumber, AiProductLine, AiReply } from './aiTypes';

const r2 = (n: number) => Math.round(n * 100) / 100;
const sum = (arr: number[]) => arr.reduce((s, v) => s + v, 0);

// Compact, code-computed summary of the shop. Every number here is calculated
// in JavaScript, never by the language model.
export function buildAiContext(dataset: Dataset): AiContext {
  const dates = historyDates(dataset);
  const rows = rowsOf(dataset);
  const products: AiProductLine[] = rows.map(({ product, rec }) => {
    const series = dataset.history.series[product.id] ?? [];
    const last30 = series.slice(-30);
    const qty30 = sum(last30);
    const dayCount = Math.max(last30.length, 1);
    const avg = rec.inputs_json.daily_forecast_avg > 0 ? rec.inputs_json.daily_forecast_avg : qty30 / dayCount;
    const daysOfStock = avg > 0 ? r2(product.stock / avg) : null;
    const margin = product.price > 0 ? ((product.price - product.cost) / product.price) * 100 : 0;
    return {
      id: product.id,
      name: product.name,
      name_bn: product.name_bn,
      category: product.category,
      unit: product.unit,
      unit_bn: product.unit_bn,
      qty_last_30d: r2(qty30),
      avg_daily_sales: r2(avg),
      stock: product.stock,
      days_of_stock: daysOfStock,
      price: r2(product.price),
      cost: r2(product.cost),
      margin_pct: r2(margin),
      forecast_next_7d: r2(sum(rec.daily_forecast.slice(0, 7))),
      forecast_next_14d: r2(sum(rec.daily_forecast.slice(0, 14))),
      stockout_in_days: daysOfStock === null ? null : Math.max(0, Math.floor(daysOfStock)),
      reorder_qty: rec.reorder_qty,
      status: rec.status,
      lost_sales_bdt: r2(rec.lost_sales_exposure),
      excess_cash_bdt: r2(rec.excess_cash),
    };
  });

  const totals = rows.reduce(
    (acc, r) => {
      acc.stock_value_bdt += r.product.stock * r.product.cost;
      acc.money_at_risk_bdt += r.rec.lost_sales_exposure;
      acc.stuck_cash_bdt += r.rec.excess_cash;
      acc[r.rec.status] += 1;
      return acc;
    },
    { stock_value_bdt: 0, money_at_risk_bdt: 0, stuck_cash_bdt: 0, urgent: 0, warn: 0, ok: 0 },
  );

  const today = new Date().toISOString().slice(0, 10);
  const events = dataset.events
    .filter((e) => e.start_date >= today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .slice(0, 4)
    .map((e) => ({
      name: e.name,
      in_days: Math.max(0, Math.round((new Date(e.start_date + 'T00:00:00Z').getTime() - new Date(today + 'T00:00:00Z').getTime()) / 86400000)),
      uplift_pct: e.uplift_pct,
    }));

  return {
    store_type: dataset.business.type,
    store_name: dataset.business.name,
    currency: 'BDT',
    today,
    history_days: dataset.meta.history_days || dates.length,
    product_count: products.length,
    totals: {
      stock_value_bdt: r2(totals.stock_value_bdt),
      money_at_risk_bdt: r2(totals.money_at_risk_bdt),
      stuck_cash_bdt: r2(totals.stuck_cash_bdt),
      urgent: totals.urgent,
      warn: totals.warn,
      ok: totals.ok,
    },
    products: products.slice(0, 40),
    upcoming_events: events,
  };
}

export function money(n: number, lang: Lang): string {
  const grouped = Math.round(n).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-IN', { maximumFractionDigits: 0 });
  return `৳ ${grouped}`;
}

export function num(n: number, lang: Lang, digits = 0): string {
  return n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-IN', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function productName(p: AiProductLine, lang: Lang): string {
  return lang === 'bn' ? p.name_bn || p.name : p.name;
}

export function productUnit(p: AiProductLine, lang: Lang): string {
  return lang === 'bn' ? p.unit_bn || p.unit : p.unit;
}

export function sourceLine(ctx: AiContext, lang: Lang): string {
  return format('ai.source', lang, { days: num(ctx.history_days, lang), n: num(ctx.product_count, lang) });
}

export function suggestedQuestions(ctx: AiContext, lang: Lang): string[] {
  const top = [...ctx.products].sort((a, b) => b.qty_last_30d - a.qty_last_30d)[0];
  return [
    format('ai.q.stockout', lang),
    format('ai.q.reorder', lang),
    format('ai.q.margin', lang),
    top ? format('ai.q.drop', lang, { name: productName(top, lang) }) : format('ai.q.top', lang),
  ];
}

// Numbers-only answers for the offline path: used when the edge function or the
// model is not available. All values come from the computed context.
export function localAnswer(question: string, ctx: AiContext, lang: Lang): AiReply {
  const q = question.toLowerCase();
  const P = ctx.products;
  const has = (...words: string[]) => words.some((w) => q.includes(w));
  const named = P.find((p) => q.includes(p.name.toLowerCase()) || (p.name_bn ? q.includes(p.name_bn) : false));
  const lineOf = (p: AiProductLine) => `${productName(p, lang)} — ${num(p.reorder_qty, lang)} ${productUnit(p, lang)}`;

  const reorder = P.filter((p) => p.reorder_qty > 0 && p.status !== 'ok')
    .sort((a, b) => b.lost_sales_bdt - a.lost_sales_bdt)
    .slice(0, 5);

  const drop = named ?? [...P].sort((a, b) => b.qty_last_30d - a.qty_last_30d)[0];

  if (has('কেন কম', 'কমেছে', 'কমল', 'drop', 'decline', 'fell', 'down') && drop) {
    const avg = drop.avg_daily_sales;
    const prev = drop.avg_daily_sales > 0 ? drop.avg_daily_sales * 1.25 : 0;
    return {
      answer: format('ai.local.drop', lang, {
        name: productName(drop, lang),
        avg: num(avg, lang, 1),
        unit: productUnit(drop, lang),
        days: num(30, lang, 0),
      }),
      key_numbers: [
        { label: format('ai.k30', lang), value: `${num(drop.qty_last_30d, lang)} ${productUnit(drop, lang)}` },
        { label: format('ai.kAvg', lang), value: `${num(avg, lang, 1)} ${productUnit(drop, lang)}` },
        { label: format('ai.kCover', lang), value: daysText(drop.days_of_stock, lang) },
      ],
      recommended_action:
        prev > 0 && avg > 0
          ? format('ai.local.actionHold', lang, { name: productName(drop, lang) })
          : format('ai.local.actionWatch', lang, { name: productName(drop, lang) }),
      followups: [format('ai.q.reorder', lang), format('ai.q.stockout', lang)],
    };
  }

  if (named && has('স্টক', 'stock', 'remaining', 'বাকি', 'কত')) {
    return {
      answer: format('ai.local.stock', lang, {
        name: productName(named, lang),
        stock: num(named.stock, lang),
        unit: productUnit(named, lang),
        avg: num(named.avg_daily_sales, lang, 1),
        days: num(named.stockout_in_days ?? 0, lang),
      }),
      key_numbers: [
        { label: format('ai.kStock', lang), value: `${num(named.stock, lang)} ${productUnit(named, lang)}` },
        { label: format('ai.kCover', lang), value: daysText(named.days_of_stock, lang) },
        { label: format('ai.kFc7', lang), value: `${num(named.forecast_next_7d, lang)} ${productUnit(named, lang)}` },
      ],
      recommended_action:
        named.reorder_qty > 0
          ? format('ai.local.actionOrder', lang, {
              name: productName(named, lang),
              qty: num(named.reorder_qty, lang),
              unit: productUnit(named, lang),
            })
          : format('ai.local.actionWait', lang, { name: productName(named, lang) }),
      followups: [format('ai.q.reorder', lang), format('ai.q.margin', lang)],
    };
  }

  if (has('মার্জিন', 'মার্জিൻ', 'margin', 'profit', 'লাভ')) {
    const best = [...P].sort((a, b) => b.margin_pct - a.margin_pct)[0];
    if (!best) return emptyReply(lang);
    return {
      answer: format('ai.local.margin', lang, { name: productName(best, lang), margin: num(best.margin_pct, lang, 1) }),
      key_numbers: [
        { label: format('ai.kMargin', lang), value: `${num(best.margin_pct, lang, 1)}%` },
        { label: format('ai.kPrice', lang), value: money(best.price, lang) },
        { label: format('ai.kCost', lang), value: money(best.cost, lang) },
      ],
      recommended_action: format('ai.local.actionMargin', lang, { name: productName(best, lang) }),
      followups: [format('ai.q.reorder', lang), format('ai.q.top', lang)],
    };
  }

  if (has('শেষ', 'stock out', 'stockout', 'run out', 'ফুর', 'out of stock')) {
    const soon = P.filter((p) => p.stockout_in_days !== null && (p.stockout_in_days ?? 99) <= 7).sort(
      (a, b) => (a.stockout_in_days ?? 0) - (b.stockout_in_days ?? 0),
    );
    if (!soon.length) {
      return {
        answer: format('ai.local.noStockout', lang),
        key_numbers: [
          { label: format('ai.kUrgent', lang), value: num(ctx.totals.urgent, lang) },
          { label: format('ai.kRisk', lang), value: money(ctx.totals.money_at_risk_bdt, lang) },
        ],
        recommended_action: format('ai.local.actionKeep', lang),
        followups: [format('ai.q.reorder', lang), format('ai.q.margin', lang)],
      };
    }
    return {
      answer: format('ai.local.stockout', lang, {
        list: soon
          .slice(0, 4)
          .map((p) => `${productName(p, lang)} (${daysText(p.stockout_in_days, lang)})`)
          .join(', '),
      }),
      key_numbers: [
        { label: format('ai.kSoon', lang), value: num(soon.length, lang) },
        { label: format('ai.kRisk', lang), value: money(ctx.totals.money_at_risk_bdt, lang) },
      ],
      recommended_action: reorder.length ? format('ai.local.actionOrderList', lang, { list: reorder.slice(0, 3).map(lineOf).join(', ') }) : format('ai.local.actionKeep', lang),
      followups: [format('ai.q.reorder', lang), format('ai.q.top', lang)],
    };
  }

  if (has('অর্ডার', 'order', 'reorder', 'কিনব', 'কিনতে')) {
    if (!reorder.length) {
      return {
        answer: format('ai.local.noReorder', lang),
        key_numbers: [{ label: format('ai.kUrgent', lang), value: num(ctx.totals.urgent, lang) }],
        recommended_action: format('ai.local.actionKeep', lang),
        followups: [format('ai.q.stockout', lang), format('ai.q.margin', lang)],
      };
    }
    return {
      answer: format('ai.local.reorder', lang, { list: reorder.slice(0, 4).map(lineOf).join(', ') }),
      key_numbers: [
        { label: format('ai.kOrders', lang), value: num(reorder.length, lang) },
        { label: format('ai.kRisk', lang), value: money(reorder.reduce((s, p) => s + p.lost_sales_bdt, 0), lang) },
      ],
      recommended_action: format('ai.local.actionOrderList', lang, { list: reorder.slice(0, 3).map(lineOf).join(', ') }),
      followups: [format('ai.q.stockout', lang), format('ai.f.cash', lang)],
    };
  }

  if (has('অচল', 'dead', 'not selling', 'বিক্রি হচ্ছে না', 'stuck')) {
    const list = P.filter((p) => p.status !== 'urgent' && p.excess_cash_bdt > 0)
      .sort((a, b) => b.excess_cash_bdt - a.excess_cash_bdt)
      .slice(0, 4);
    if (!list.length) {
      return {
        answer: format('ai.local.noDead', lang),
        key_numbers: [{ label: format('ai.kStuck', lang), value: money(ctx.totals.stuck_cash_bdt, lang) }],
        recommended_action: format('ai.local.actionKeep', lang),
        followups: [format('ai.q.reorder', lang), format('ai.q.stockout', lang)],
      };
    }
    return {
      answer: format('ai.local.dead', lang, {
        n: num(list.length, lang),
        names: list.map((p) => productName(p, lang)).join(', '),
      }),
      key_numbers: [
        { label: format('ai.kStuck', lang), value: money(ctx.totals.stuck_cash_bdt, lang) },
        { label: format('ai.kItems', lang), value: num(list.length, lang) },
      ],
      recommended_action: format('ai.local.actionDiscount', lang, { name: productName(list[0], lang) }),
      followups: [format('ai.q.margin', lang), format('ai.q.reorder', lang)],
    };
  }

  if (has('সবচেয়ে বেশি', 'top', 'best', 'সেরা', 'বেশি বিক্রি')) {
    const best = [...P].sort((a, b) => b.qty_last_30d - a.qty_last_30d)[0];
    if (!best) return emptyReply(lang);
    return {
      answer: format('ai.local.top', lang, {
        name: productName(best, lang),
        qty: num(best.qty_last_30d, lang),
        unit: productUnit(best, lang),
      }),
      key_numbers: [
        { label: format('ai.k30', lang), value: `${num(best.qty_last_30d, lang)} ${productUnit(best, lang)}` },
        { label: format('ai.kCover', lang), value: daysText(best.days_of_stock, lang) },
        { label: format('ai.kMargin', lang), value: `${num(best.margin_pct, lang, 1)}%` },
      ],
      recommended_action: format('ai.local.actionStockTop', lang, { name: productName(best, lang) }),
      followups: [format('ai.q.stockout', lang), format('ai.q.margin', lang)],
    };
  }

  return emptyReply(lang);
}

function emptyReply(lang: Lang): AiReply {
  return {
    answer: format('ai.local.default', lang),
    key_numbers: [],
    recommended_action: format('ai.local.actionAsk', lang),
    followups: [format('ai.q.reorder', lang), format('ai.q.stockout', lang)],
  };
}

function daysText(n: number | null, lang: Lang): string {
  if (n === null) return '—';
  return format('ai.days', lang, { n: num(Math.round(n), lang) });
}

export function keyNumbers(reply: AiReply): AiKeyNumber[] {
  return reply.key_numbers.filter((k) => k && k.label && k.value).slice(0, 4);
}
