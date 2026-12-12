// Build the synthetic demo datasets in data/demo/*.json.
// Fixed seed: the same data every run, so charts and screenshots never drift.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rng, normal } from './engine/rng.mjs';
import { dateRange, addDays } from './engine/dates.mjs';
import { runPipeline } from './engine/pipeline.mjs';
import { DEFAULT_EVENTS, estimateEventUplift, festivalKey } from './engine/events.mjs';
import { round2 } from './engine/forecast.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'data', 'demo');

// History spans Eid 2026 (20 March) and Pohela Boishakh 2026 (14 April),
// so the uplift is measurable from real past occurrences.
const HISTORY_START = '2025-12-01';
const HISTORY_END = '2026-12-11';
const dates = dateRange(HISTORY_START, HISTORY_END);
const last = dates[dates.length - 1];

const EVENTS = [...DEFAULT_EVENTS];

// Ramp 0..1 over the 14 days before Eid. Zero outside the window.
function eidRamp(iso) {
  for (const ev of ['2026-03-20', '2025-03-31']) {
    const diff = (new Date(iso) - new Date(ev)) / 86400000;
    if (diff >= -14 && diff <= 0) return 0.55 + 0.45 * ((14 + diff) / 14);
  }
  return 0;
}

function boishakhRamp(iso) {
  const diff = (new Date(iso) - new Date('2026-04-14')) / 86400000;
  if (diff >= -10 && diff <= 0) return 0.55 + 0.45 * ((10 + diff) / 10);
  return 0;
}

const weekly = {
  supershop: [0.95, 0.9, 0.92, 0.96, 1.0, 1.18, 1.15], // Sun..Sat, weekend boost
  onlineseller: [0.85, 0.9, 0.95, 1.05, 1.15, 1.25, 1.0],
  'small-business': [1.0, 0.95, 0.95, 1.0, 1.05, 1.1, 1.0],
};

function makeSeries(p, storeType, seed) {
  const rand = rng(seed);
  const factor = weekly[storeType];
  const out = [];
  let level = p.base;
  for (let i = 0; i < dates.length; i += 1) {
    const d = dates[i];
    const wd = new Date(d + 'T00:00:00Z').getUTCDay();
    level = level + (p.base - level) * 0.02; // slow mean reversion
    let mu = level * factor[wd];
    if (p.eid) mu *= 1 + (p.eid - 1) * eidRamp(d);
    if (p.boishakh) mu *= 1 + (p.boishakh - 1) * boishakhRamp(d);

    if (p.dead && d > addDays(last, -90)) {
      out.push(0);
      continue;
    }
    if (p.slow) mu *= 0.25;
    if (p.stockout && d >= addDays(last, -9) && d <= addDays(last, -5)) {
      out.push(0);
      continue;
    }
    if (p.intermittent) {
      mu *= 0.35;
      if (rand() < 0.55) {
        out.push(0);
        continue;
      }
    }
    const noise = 1 + normal(rand) * (p.noise ?? 0.18);
    out.push(Math.max(0, Math.round(mu * noise)));
  }
  return out;
}

const supershop = {
  type: 'supershop',
  name: 'Rahim Super Shop',
  name_bn: 'রহিম সুপার শপ',
  products: [
    { sku: 'SS-001', name: 'Chinigura Rice', name_bn: 'চিনিগুড়া চাল', category: 'grocery', category_bn: 'মুদি', unit: 'kg', unit_bn: 'কেজি', price: 120, cost: 100, stock: 270, lead_time_days: 3, base: 15, eid: 1.55 },
    { sku: 'SS-002', name: 'Soybean Oil', name_bn: 'সয়াবিন তেল', category: 'oil', category_bn: 'তেল', unit: 'litre', unit_bn: 'লিটার', price: 185, cost: 170, stock: 30, lead_time_days: 4, base: 22, eid: 1.7 },
    { sku: 'SS-003', name: 'Sugar', name_bn: 'চিনি', category: 'grocery', category_bn: 'মুদি', unit: 'kg', unit_bn: 'কেজি', price: 120, cost: 100, stock: 40, lead_time_days: 3, base: 15, eid: 1.9 },
    { sku: 'SS-004', name: 'Masur Dal', name_bn: 'মসুর ডাল', category: 'grocery', category_bn: 'মুদি', unit: 'kg', unit_bn: 'কেজি', price: 140, cost: 118, stock: 70, lead_time_days: 3, base: 12, eid: 1.5 },
    { sku: 'SS-005', name: 'Milk Powder', name_bn: 'গুঁড়া দুধ', category: 'dairy', category_bn: 'দুধ ও ডিম', unit: 'packet', unit_bn: 'প্যাকেট', price: 780, cost: 700, stock: 9, lead_time_days: 5, base: 4.2, eid: 1.4 },
    { sku: 'SS-006', name: 'Eggs', name_bn: 'ডিম', category: 'dairy', category_bn: 'দুধ ও ডিম', unit: 'dozen', unit_bn: 'ডজন', price: 150, cost: 132, stock: 5, lead_time_days: 2, base: 20, eid: 1.3, noise: 0.22 },
    { sku: 'SS-007', name: 'Flour', name_bn: 'আটা', category: 'grocery', category_bn: 'মুদি', unit: 'kg', unit_bn: 'কেজি', price: 70, cost: 58, stock: 300, lead_time_days: 3, base: 16, eid: 1.45 },
    { sku: 'SS-008', name: 'Salt', name_bn: 'লবণ', category: 'grocery', category_bn: 'মুদি', unit: 'kg', unit_bn: 'কেজি', price: 40, cost: 30, stock: 150, lead_time_days: 3, base: 8 },
    { sku: 'SS-009', name: 'Tea Leaves', name_bn: 'চা পাতা', category: 'grocery', category_bn: 'মুদি', unit: 'packet', unit_bn: 'প্যাকেট', price: 320, cost: 275, stock: 50, lead_time_days: 4, base: 5.5 },
    { sku: 'SS-010', name: 'Biscuits', name_bn: 'বিস্কুট', category: 'snacks', category_bn: 'স্ন্যাকস', unit: 'packet', unit_bn: 'প্যাকেট', price: 60, cost: 48, stock: 220, lead_time_days: 3, base: 26, eid: 1.3 },
    { sku: 'SS-011', name: 'Soft Drink', name_bn: 'কোমল পানীয়', category: 'drinks', category_bn: 'পানীয়', unit: 'bottle', unit_bn: 'বোতল', price: 35, cost: 25, stock: 600, lead_time_days: 2, base: 42, eid: 1.6, boishakh: 1.7 },
    { sku: 'SS-012', name: 'Chips', name_bn: 'চিপস', category: 'snacks', category_bn: 'স্ন্যাকস', unit: 'packet', unit_bn: 'প্যাকেট', price: 25, cost: 18, stock: 400, lead_time_days: 3, base: 30, boishakh: 1.5 },
    { sku: 'SS-013', name: 'Soap', name_bn: 'সাবান', category: 'grocery', category_bn: 'মুদি', unit: 'piece', unit_bn: 'পিস', price: 65, cost: 50, stock: 45, lead_time_days: 4, base: 10 },
    { sku: 'SS-014', name: 'Detergent', name_bn: 'ডিটারজেন্ট', category: 'grocery', category_bn: 'মুদি', unit: 'packet', unit_bn: 'প্যাকেট', price: 110, cost: 88, stock: 55, lead_time_days: 4, base: 9 },
    { sku: 'SS-015', name: 'Ghee', name_bn: 'ঘি', category: 'oil', category_bn: 'তেল', unit: 'jar', unit_bn: 'জার', price: 950, cost: 820, stock: 26, lead_time_days: 5, base: 2, dead: true },
    { sku: 'SS-016', name: 'Dry Fish', name_bn: 'শুঁটকি', category: 'grocery', category_bn: 'মুদি', unit: 'kg', unit_bn: 'কেজি', price: 900, cost: 760, stock: 24, lead_time_days: 4, base: 1.4, slow: true },
    { sku: 'SS-017', name: 'Dates', name_bn: 'খেজুর', category: 'grocery', category_bn: 'মুদি', unit: 'kg', unit_bn: 'কেজি', price: 320, cost: 240, stock: 20, lead_time_days: 5, base: 3, eid: 3.2, boishakh: 1.6 },
    { sku: 'SS-018', name: 'Semai', name_bn: 'সেমাই', category: 'grocery', category_bn: 'মুদি', unit: 'packet', unit_bn: 'প্যাকেট', price: 120, cost: 95, stock: 34, lead_time_days: 4, base: 4, eid: 2.8, boishakh: 1.9 },
    { sku: 'SS-019', name: 'Hand Sanitizer', name_bn: 'হ্যান্ড স্যানিটাইজার', category: 'grocery', category_bn: 'মুদি', unit: 'bottle', unit_bn: 'বোতল', price: 85, cost: 62, stock: 18, lead_time_days: 4, base: 1.8, intermittent: true },
  ],
};

const online = {
  type: 'onlineseller',
  name: 'Nusrat Closet',
  name_bn: 'নুসরাত ক্লোজেট',
  products: [
    { sku: 'ON-001', name: 'Jamdani Saree', name_bn: 'জামদানি শাড়ি', category: 'saree', category_bn: 'শাড়ি', unit: 'piece', unit_bn: 'পিস', price: 3200, cost: 2400, stock: 8, lead_time_days: 7, base: 1.6, eid: 2.4, noise: 0.3 },
    { sku: 'ON-002', name: 'Cotton Three Piece', name_bn: 'কটন থ্রি-পিস', category: 'threepiece', category_bn: 'থ্রি-পিস', unit: 'piece', unit_bn: 'পিস', price: 1850, cost: 1350, stock: 12, lead_time_days: 6, base: 2.8, eid: 2.1, noise: 0.3 },
    { sku: 'ON-003', name: 'Cotton Panjabi', name_bn: 'কটন পাঞ্জাবি', category: 'panjabi', category_bn: 'পাঞ্জাবি', unit: 'piece', unit_bn: 'পিস', price: 1450, cost: 1050, stock: 9, lead_time_days: 6, base: 2.2, eid: 2.6, noise: 0.3 },
    { sku: 'ON-004', name: 'Kurti', name_bn: 'কুর্তি', category: 'kurti', category_bn: 'কুর্তি', unit: 'piece', unit_bn: 'পিস', price: 890, cost: 620, stock: 30, lead_time_days: 5, base: 4.5, noise: 0.28 },
    { sku: 'ON-005', name: 'Silk Scarf', name_bn: 'সিল্ক স্কার্ফ', category: 'accessory', category_bn: 'অ্যাকসেসরিজ', unit: 'piece', unit_bn: 'পিস', price: 650, cost: 420, stock: 26, lead_time_days: 5, base: 3.2, eid: 1.5 },
    { sku: 'ON-006', name: 'Handbag', name_bn: 'হ্যান্ডব্যাগ', category: 'accessory', category_bn: 'অ্যাক্সেসরিজ', unit: 'piece', unit_bn: 'পিস', price: 1250, cost: 900, stock: 14, lead_time_days: 7, base: 1.9 },
    { sku: 'ON-007', name: 'Block Print Saree', name_bn: 'ব্লক প্রিন্ট শাড়ি', category: 'saree', category_bn: 'শাড়ি', unit: 'piece', unit_bn: 'পিস', price: 2450, cost: 1800, stock: 9, lead_time_days: 7, base: 1.2, eid: 2.2 },
    { sku: 'ON-008', name: 'Denim Skirt', name_bn: 'ডেনিম স্কার্ট', category: 'western', category_bn: 'ওয়েস্টার্ন', unit: 'piece', unit_bn: 'পিস', price: 1150, cost: 820, stock: 20, lead_time_days: 6, base: 1.5, slow: true },
    { sku: 'ON-009', name: 'Bridal Lehenga', name_bn: 'ব্রাইডাল লেহেঙ্গা', category: 'bridal', category_bn: 'ব্রাইডাল', unit: 'piece', unit_bn: 'পিস', price: 8500, cost: 6800, stock: 10, lead_time_days: 10, base: 0.4, noise: 0.5 },
    { sku: 'ON-010', name: 'Batik Scarf', name_bn: 'বাটিক স্কার্ফ', category: 'accessory', category_bn: 'অ্যাক্সেসরিজ', unit: 'piece', unit_bn: 'পিস', price: 420, cost: 280, stock: 44, lead_time_days: 5, base: 2.6, dead: true },
    { sku: 'ON-011', name: 'Embroidered Kurti', name_bn: 'এমব্রয়ডারি কুর্তি', category: 'kurti', category_bn: 'কুর্তি', unit: 'piece', unit_bn: 'পিস', price: 1250, cost: 920, stock: 16, lead_time_days: 6, base: 2.4, eid: 1.8, noise: 0.32 },
    { sku: 'ON-012', name: 'Nightdress', name_bn: 'নাইটড্রেস', category: 'western', category_bn: 'ওয়েস্টার্ন', unit: 'piece', unit_bn: 'পিস', price: 720, cost: 520, stock: 38, lead_time_days: 5, base: 3.6, intermittent: true },
  ],
};

const small = {
  type: 'small-business',
  name: 'Karim Stationery & Electronics',
  name_bn: 'করিম স্টেশনারি ও ইলেকট্রনিক্স',
  products: [
    { sku: 'SM-001', name: 'A4 Paper Rim', name_bn: 'এ৪ পেপার রিম', category: 'stationery', category_bn: 'স্টেশনারি', unit: 'rim', unit_bn: 'রিম', price: 480, cost: 420, stock: 6, lead_time_days: 5, base: 2.2, eid: 1.2 },
    { sku: 'SM-002', name: 'Ball Pen', name_bn: 'বলপেন', category: 'stationery', category_bn: 'স্টেশনারি', unit: 'piece', unit_bn: 'পিস', price: 12, cost: 8, stock: 400, lead_time_days: 3, base: 34 },
    { sku: 'SM-003', name: 'Notebook', name_bn: 'খাতা', category: 'stationery', category_bn: 'স্টেশনারি', unit: 'piece', unit_bn: 'পিস', price: 60, cost: 42, stock: 220, lead_time_days: 4, base: 18 },
    { sku: 'SM-004', name: 'USB Cable', name_bn: 'ইউএসবি কেবল', category: 'electronics', category_bn: 'ইলেকট্রনিক্স', unit: 'piece', unit_bn: 'পিস', price: 150, cost: 95, stock: 9, lead_time_days: 6, base: 3.4 },
    { sku: 'SM-005', name: 'Earphone', name_bn: 'ইয়ারফোন', category: 'electronics', category_bn: 'ইলেকট্রনিক্স', unit: 'piece', unit_bn: 'পিস', price: 350, cost: 240, stock: 24, lead_time_days: 7, base: 2.6 },
    { sku: 'SM-006', name: 'LED Bulb', name_bn: 'এলইডি বাল্ব', category: 'electronics', category_bn: 'ইলেকট্রনিক্স', unit: 'piece', unit_bn: 'পিস', price: 180, cost: 130, stock: 30, lead_time_days: 5, base: 4.2 },
    { sku: 'SM-007', name: 'Extension Board', name_bn: 'এক্সটেনশন বোর্ড', category: 'electronics', category_bn: 'ইলেকট্রনিক্স', unit: 'piece', unit_bn: 'পিস', price: 420, cost: 320, stock: 11, lead_time_days: 6, base: 1.5 },
    { sku: 'SM-008', name: 'Geometry Box', name_bn: 'জ্যামিতি বক্স', category: 'stationery', category_bn: 'স্টেশনারি', unit: 'piece', unit_bn: 'পিস', price: 95, cost: 68, stock: 52, lead_time_days: 4, base: 3.2, eid: 1.4 },
    { sku: 'SM-009', name: 'Calculator', name_bn: 'ক্যালকুলেটর', category: 'electronics', category_bn: 'ইলেকট্রনিক্স', unit: 'piece', unit_bn: 'পিস', price: 850, cost: 700, stock: 16, lead_time_days: 8, base: 0.9 },
    { sku: 'SM-010', name: 'Old Phone Charger', name_bn: 'পুরনো ফোন চার্জার', category: 'electronics', category_bn: 'ইলেকট্রনিক্স', unit: 'piece', unit_bn: 'পিস', price: 250, cost: 190, stock: 22, lead_time_days: 6, base: 1.1, dead: true },
  ],
};

const stores = [supershop, online, small];
mkdirSync(OUT, { recursive: true });

for (const [i, store] of stores.entries()) {
  const products = store.products.map((p, j) => {
    const series = makeSeries(p, store.type, 1000 * (i + 1) + j * 37);
    return {
      id: p.sku.toLowerCase(),
      sku: p.sku,
      name: p.name,
      name_bn: p.name_bn,
      category: p.category,
      category_bn: p.category_bn,
      unit: p.unit,
      unit_bn: p.unit_bn,
      price: p.price,
      cost: p.cost,
      stock: p.stock,
      lead_time_days: p.lead_time_days,
      moq: 1,
      pack_size: p.pack_size ?? 1,
      series,
    };
  });

  const events = EVENTS.map((ev) => {
    const key = festivalKey(ev.name);
    // Uplift is measured on the whole shop, not on one product.
    const totals = dates.map((_, i) => products.reduce((s, p) => s + p.series[i], 0));
    const est = estimateEventUplift(totals, dates, EVENTS, key);
    return {
      ...ev,
      uplift_pct: est.uplift_pct,
      n_observations: est.n_observations,
      is_upcoming: ev.start_date > last,
    };
  });

  const dataset = runPipeline({
    storeType: store.type,
    businessName: store.name,
    businessNameBn: store.name_bn,
    dates,
    products,
    events,
    settings: { reviewDays: 7, serviceLevel: 0.95 },
  });

  dataset.history = {
    start: dates[0],
    end: dates[dates.length - 1],
    series: Object.fromEntries(products.map((p) => [p.id, p.series])),
  };
  dataset.summary = {
    products: products.length,
    days: dates.length,
    urgent: dataset.recommendations.filter((r) => r.status === 'urgent').length,
    warn: dataset.recommendations.filter((r) => r.status === 'warn').length,
    ok: dataset.recommendations.filter((r) => r.status === 'ok').length,
    lost_sales: round2(dataset.recommendations.reduce((s, r) => s + r.lost_sales_exposure, 0)),
    lost_margin: round2(dataset.recommendations.reduce((s, r) => s + r.lost_margin, 0)),
    excess_cash: round2(dataset.recommendations.reduce((s, r) => s + r.excess_cash, 0)),
  };

  const file = join(OUT, `${store.type}.json`);
  writeFileSync(file, JSON.stringify(dataset));
  console.log(`wrote ${file}  (${products.length} products, ${dataset.summary.urgent} urgent)`);
}
