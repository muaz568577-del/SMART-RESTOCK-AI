// End-to-end run: series -> forecast -> metrics -> restock -> risk -> class -> advisory.
// One failing product must never stop the whole run (PRD 10.13).

import { mean, lastNonZeroAge, residualSigma } from './prep.mjs';
import { buildForecast, selectModel, round2 } from './forecast.mjs';
import { restock } from './restock.mjs';
import { moneyAtRisk } from './risk.mjs';
import { classifyProduct, fastThresholdFrom } from './stockclass.mjs';
import { buildAdvisory } from './advisory.mjs';
import { addDays } from './dates.mjs';

const HORIZON = 30;
const RISK_HORIZON = 14;
const COVER_DAYS = 30;

export function runPipeline({ storeType, businessName, businessNameBn, dates, products, events = [], settings = {} }) {
  const lastDate = dates[dates.length - 1];
  const reviewDays = settings.reviewDays ?? 7;
  const serviceLevel = settings.serviceLevel ?? 0.95;
  const historyDays = dates.length;

  const dailyAverages = products.map((p) => mean(p.series.slice(-28)));
  const fastCut = fastThresholdFrom(dailyAverages);

  const recommendations = [];
  const metrics = [];
  const forecasts = {};
  const notes = [];

  products.forEach((p, idx) => {
    try {
      const insufficient = historyDays < 56;
      const selection = selectModel(p.series);
      const fc = buildForecast(p.series, lastDate, { horizon: HORIZON, model: selection.chosen });
      const dailyAvg = dailyAverages[idx];
      const sigma = residualSigma(p.series.slice(-56), fc.dailyForecastFitted?.filter(Boolean) ?? []) || fc.sigma;

      const rs = restock({
        onHand: p.stock,
        inbound: p.inbound ?? 0,
        dailyAvg,
        sigma,
        leadTimeDays: p.lead_time_days,
        reviewDays,
        serviceLevel,
        moq: p.moq ?? 1,
        packSize: p.pack_size ?? 1,
        horizon: HORIZON,
      });

      const risk = moneyAtRisk({
        onHand: p.stock,
        forecast: fc.yhat,
        price: p.price,
        cost: p.cost,
        inbound: p.inbound ?? 0,
        horizon: RISK_HORIZON,
        coverDays: COVER_DAYS,
        safetyStockValue: rs.safetyStock,
      });

      const lastSaleAge = lastNonZeroAge(p.series);
      const stockClass = p.stock === 0 && dailyAvg === 0
        ? 'dead'
        : classifyProduct({ onHand: p.stock, dailyAvg, daysOfCover: rs.daysOfCover, lastSaleAge }, fastCut);
      const reorderBy = addDays(lastDate, rs.daysUntilOrder);

      const base = {
        name: p.name,
        nameBn: p.name_bn,
        unit: p.unit,
        unitBn: p.unit_bn,
        status: rs.status,
        stockClass,
        daysOfCover: rs.daysOfCover,
        reorderQty: rs.reorderQty,
        reorderBy,
        daysUntilOrder: rs.daysUntilOrder,
        daysUntilOrder: rs.daysUntilOrder,
        lostSalesExposure: risk.lostSalesExposure,
        excessCash: risk.excessCash,
        lastSaleAge,
        horizon: RISK_HORIZON,
        insufficient,
      };

      const reason_bn = buildAdvisory({ ...base, lang: 'bn' });
      const reason_en = buildAdvisory({ ...base, lang: 'en' });

      recommendations.push({
        product_id: p.id,
        status: rs.status,
        stock_class: stockClass,
        days_of_cover: round2(rs.daysOfCover),
        reorder_qty: rs.reorderQty,
        reorder_by: reorderBy,
        lost_sales_exposure: round2(risk.lostSalesExposure),
        lost_margin: round2(risk.lostMargin),
        excess_cash: round2(risk.excessCash),
        shortage_units: round2(risk.shortageUnits),
        excess_units: round2(risk.excessUnits),
        last_sale_age: lastSaleAge,
        reason_bn,
        reason_en,
        inputs_json: {
          ...rs.inputs,
          model: fc.model,
          daily_forecast_avg: round2(dailyAvg),
          event_multiplier: 1,
          history_days: historyDays,
          risk_horizon: RISK_HORIZON,
          cover_days: COVER_DAYS,
        },
        daily_forecast: fc.yhat,
      });

      metrics.push({
        product_id: p.id,
        model: selection.chosen,
        wape: selection.wape,
        bias: selection.bias,
        baseline_wape: selection.baseline_wape,
        n_folds: selection.n_folds,
      });

      forecasts[p.id] = { dates: fc.dates, yhat: fc.yhat, lower: fc.lower, upper: fc.upper };
    } catch (err) {
      notes.push(`product ${p.sku}: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  const runId = `demo-${storeType}`;
  return {
    run: { id: runId, store_type: storeType, status: notes.length === products.length ? 'failed' : 'success', model_version: 'v2.1', finished_at: lastDate, notes },
    business: { type: storeType, name: businessName, name_bn: businessNameBn },
    products: products.map(({ series, ...rest }) => rest),
    meta: {
      synthetic: true,
      history_start: dates[0],
      history_end: lastDate,
      history_days: historyDays,
      forecast_start: addDays(lastDate, 1),
      generated_by: 'backend/generate_demo.mjs',
    },
    events,
    recommendations,
    metrics,
    forecasts,
  };
}
