// Small HTTP API for the demo. The frontend does not need it (it reads the
// generated JSON), but this makes the backend runnable and testable:
//   npm run backend
//   GET  /api/health
//   GET  /api/demo/:storeType        supershop | onlineseller | small-business
//   POST /api/analyze                { storeType, rows: [{date, product, qty, ...}] }

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPipeline } from './engine/pipeline.mjs';
import { dateRange } from './engine/dates.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 8787);
const STORES = { supershop: 'supershop', onlineseller: 'onlineseller', 'small-business': 'small-business' };

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

// Group uploaded rows into products and a dense daily series.
function rowsToProducts(rows) {
  const dates = rows.map((r) => r.date).sort();
  const allDates = dateRange(dates[0], dates[dates.length - 1]);
  const idx = new Map(allDates.map((d, i) => [d, i]));
  const grouped = new Map();
  for (const row of rows) {
    const key = String(row.product);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }
  const products = [];
  let n = 0;
  for (const [name, list] of grouped) {
    n += 1;
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const series = new Array(allDates.length).fill(0);
    for (const row of sorted) series[idx.get(row.date) ?? 0] += Number(row.qty) || 0;
    const latest = [...sorted].reverse();
    products.push({
      id: `up-${n}`,
      sku: `UP-${String(n).padStart(3, '0')}`,
      name,
      name_bn: name,
      category: sorted[0].category ?? 'general',
      category_bn: sorted[0].category ?? 'সাধারণ',
      unit: 'unit',
      unit_bn: 'ইউনিট',
      price: latest.find((r) => r.price !== undefined)?.price ?? 100,
      cost: latest.find((r) => r.cost !== undefined)?.cost ?? 80,
      stock: latest.find((r) => r.stock !== undefined)?.stock ?? 0,
      lead_time_days: 3,
      moq: 1,
      pack_size: 1,
      series,
    });
  }
  return { allDates, products };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`);

  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (url.pathname === '/api/health') return json(res, 200, { ok: true, service: 'demandiq-backend', version: '2.1' });

  if (url.pathname.startsWith('/api/demo/')) {
    const key = url.pathname.split('/').pop();
    const file = STORES[key];
    if (!file) return json(res, 404, { error: 'unknown store type' });
    try {
      const raw = await readFile(join(ROOT, 'data', 'demo', `${file}.json`), 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      return res.end(raw);
    } catch {
      return json(res, 500, { error: 'demo data is missing. Run: npm run demo:data' });
    }
  }

  if (url.pathname === '/api/analyze' && req.method === 'POST') {
    try {
      const body = await readJson(req);
      const rows = Array.isArray(body.rows) ? body.rows : [];
      if (!rows.length) return json(res, 400, { error: 'rows are required' });
      const storeType = STORES[body.storeType] ? body.storeType : 'supershop';
      const { allDates, products } = rowsToProducts(rows);
      const dataset = runPipeline({
        storeType,
        businessName: 'Your shop',
        businessNameBn: 'আপনার দোকান',
        dates: allDates,
        products,
        events: [],
      });
      dataset.history = { start: allDates[0], end: allDates[allDates.length - 1], series: Object.fromEntries(products.map((p) => [p.id, p.series])) };
      dataset.meta.synthetic = false;
      return json(res, 200, dataset);
    } catch (err) {
      return json(res, 400, { error: err instanceof Error ? err.message : 'bad request' });
    }
  }

  return json(res, 404, { error: 'not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`DemandIQ backend on http://127.0.0.1:${PORT}`);
});
