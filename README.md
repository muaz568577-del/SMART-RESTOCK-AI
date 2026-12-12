# DemandIQ Smart Restock

Bangla-first inventory decision app for small shops. It shows which product runs out and when,
how much to order, and how much money is at risk. Built from the DemandIQ Master PRD v2.1.

## Quick start

```bash
npm install
npm run demo:data   # writes data/demo/*.json (already committed, re-run if you change the engine)
npm run dev         # http://127.0.0.1:5173
```

Demo data is synthetic and labelled as such in the UI. No sign-in is needed.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on 127.0.0.1:5173 |
| `npm run build` | TypeScript check plus production build |
| `npm run preview` | Serve the production build |
| `npm run demo:data` | Regenerate the three demo datasets from the seeded generator |
| `npm run backend` | Backend HTTP API on 127.0.0.1:8787 |
| `npm run test:backend` | Formula tests (hand-calculated examples from the PRD) |

## Pages

- `/`, `/supershop`, `/online-seller`, `/small-business` — landing pages, one template, three configs
- `/app` — overview: decision line, 4 KPIs, products at risk, sales vs forecast, ask bar
- `/app/restock` — order table, filter and sort, "Why?" calculation panel, copy order list, CSV export
- `/app/money-at-risk` — lost sales, lost margin, stuck cash, top-10 chart, assumptions
- `/app/forecast` — sales, forecast, band, model card (WAPE, bias, baseline), WAPE table
- `/app/stock-health` — fast / healthy / slow / dead, with the rule behind each class
- `/app/events` — Eid and Pohela Boishakh calendar, measured uplift, add-event form
- `/app/upload` — CSV dropzone, row-level Bangla errors, data quality card, analysis
- `/store`, `/store/product/:id`, `/store/cart` — ShopIQ demo store; an order lowers stock

## Architecture

```
src/lib/engine.ts      local engine for uploaded CSV files (browser)
src/lib/api.ts         single data entry point: demo JSON, or Supabase with demo fallback
backend/engine/        forecast, backtest, restock, risk, stock class, advisory (Node, no deps)
backend/generate_demo.mjs   seeded synthetic data generator
backend/server.mjs     small HTTP API: /api/health, /api/demo/:type, /api/analyze
supabase/schema.sql    tables, views (latest run only), RLS, stock trigger, event seed
```

Rules kept everywhere:

- The UI never invents a number. Forecasts and risk come from the engine.
- Every recommendation has a Bangla and an English message, built from a template.
- If the model is worse than the seasonal-naive baseline, the UI says so.
- Money at risk (revenue) and stuck cash (cost) are never added together.
- Eid dates come from the events table, because the lunar calendar moves each year.

## Supabase (optional)

1. Create a project and run `supabase/schema.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Keep `VITE_DEMO_MODE=false` for live data, `true` to force demo data offline.

Only the anon key goes in the browser. The `service_role` key stays in the worker.

## Data notes

- Demo history: 1 Dec 2025 to 11 Dec 2026, three stores, seeded so results do not drift.
- The demo data hides a known event uplift on purpose; the pipeline recovers it from history.
- Uploaded CSV: `date, product, qty` required; `price, cost, stock, category` optional.
- Under 56 days of history the UI warns that advice is less reliable.
