// Worked example from the PRD (10.8): demand 15/day, lead time 3, review 7,
// sigma 4, service 95% -> safety stock 11.4, target 161.4, order 122.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restock, roundToPack } from '../engine/restock.mjs';

test('safety stock, target and order quantity match the worked example', () => {
  const r = restock({ onHand: 40, dailyAvg: 15, sigma: 4, leadTimeDays: 3, reviewDays: 7, serviceLevel: 0.95, dailyForecast: [] });
  assert.ok(Math.abs(r.safetyStock - 11.4) < 0.15, `safety stock ${r.safetyStock}`);
  assert.ok(Math.abs(r.targetStock - 161.4) < 0.2, `target ${r.targetStock}`);
  assert.equal(Math.round(r.targetStock - 40), 121);
  assert.equal(r.reorderQty, 122);
  assert.ok(Math.abs(r.daysOfCover - 2.67) < 0.02);
  assert.equal(r.status, 'urgent');
  assert.equal(r.daysUntilOrder, 0);
});

test('pack size and MOQ round the order up, never down', () => {
  assert.equal(roundToPack(121.4, 1, 1), 122);
  assert.equal(roundToPack(50, 1, 12), 60);
  assert.equal(roundToPack(5, 24, 1), 24);
  assert.equal(roundToPack(0, 10, 6), 0);
});

test('plenty of stock gives status ok and no order', () => {
  const r = restock({ onHand: 500, dailyAvg: 15, sigma: 4, leadTimeDays: 3, reviewDays: 7 });
  assert.equal(r.status, 'ok');
  assert.equal(r.reorderQty, 0);
});
