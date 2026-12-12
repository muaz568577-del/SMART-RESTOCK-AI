import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonalNaive, ses, holtWinters } from '../engine/models.mjs';
import { selectModel, buildForecast } from '../engine/forecast.mjs';

const weekly = Array.from({ length: 84 }, (_, i) => [10, 12, 9, 11, 15, 20, 18][i % 7]);

test('seasonal naive repeats the last week', () => {
  const { forecast } = seasonalNaive(weekly, 14);
  assert.equal(forecast.length, 14);
  assert.deepEqual(forecast.slice(0, 7), weekly.slice(-7));
});

test('models return the requested horizon and stay non-negative', () => {
  for (const model of [ses(weekly, 30), holtWinters(weekly, 30)]) {
    assert.equal(model.forecast.length, 30);
    assert.ok(model.forecast.every((v) => v >= 0));
  }
});

test('model selection prefers the lower WAPE and reports the baseline', () => {
  const sel = selectModel(weekly);
  assert.ok(['seasonal_naive', 'ses', 'holt_winters'].includes(sel.chosen));
  assert.equal(sel.baseline, 'seasonal_naive');
  if (sel.wape !== null && sel.baseline_wape !== null) assert.ok(sel.wape <= sel.baseline_wape + 1e-6);
});

test('forecast band stays around the point forecast', () => {
  const fc = buildForecast(weekly, '2026-12-11', { horizon: 30 });
  assert.equal(fc.dates.length, 30);
  assert.equal(fc.dates[0], '2026-12-12');
  fc.yhat.forEach((v, i) => {
    assert.ok(fc.lower[i] <= v + 1e-6);
    assert.ok(fc.upper[i] >= v - 1e-6);
  });
});
