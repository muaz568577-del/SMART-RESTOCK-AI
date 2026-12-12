// Worked example from the PRD (10.9): 14-day demand 210, stock 40, price 120,
// cost 100 -> lost sales 20,400 and lost margin 3,400.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moneyAtRisk } from '../engine/risk.mjs';
import { wape, bias } from '../engine/backtest.mjs';

test('lost sales and lost margin match the worked example', () => {
  const forecast = new Array(30).fill(210 / 14);
  const r = moneyAtRisk({ onHand: 40, forecast, price: 120, cost: 100, horizon: 14, coverDays: 30, safetyStockValue: 0 });
  assert.equal(r.shortageUnits, 170);
  assert.equal(r.lostSalesExposure, 20400);
  assert.equal(r.lostMargin, 3400);
  assert.equal(r.excessCash, 0);
});

test('excess cash uses cost, never revenue', () => {
  const r = moneyAtRisk({ onHand: 600, forecast: new Array(30).fill(10), price: 120, cost: 100, horizon: 14, coverDays: 30, safetyStockValue: 0 });
  assert.equal(r.shortageUnits, 0);
  assert.equal(r.excessUnits, 300);
  assert.equal(r.excessCash, 30000);
});

test('WAPE and bias use hand-checkable numbers', () => {
  const actual = [10, 20, 30];
  const predicted = [12, 18, 33];
  // errors: |10-12| + |20-18| + |30-33| = 7 over 60 units
  assert.ok(Math.abs(wape(actual, predicted) - (7 / 60) * 100) < 1e-9, `wape ${wape(actual, predicted)}`);
  // bias: (10-12) + (20-18) + (30-33) = -3 over 60 units
  assert.ok(Math.abs(bias(actual, predicted) - (-3 / 60) * 100) < 1e-9, `bias ${bias(actual, predicted)}`);
});
