# Smart Restock AI

**Demand forecasting and restock decisions for small shops, in Bangla and English.**

[**Live app**](https://smart-restock-ai.vercel.app) · [Report an issue](https://github.com/muaz568577-del/SMART-RESTOCK-AI/issues)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?logo=supabase&logoColor=white)

## The problem

Small shops often restock by guesswork. Popular items run out while slow items tie up cash. Smart Restock AI uses sales history to answer three questions:

1. Which product will run out, and when?
2. How much should I order?
3. How much money is at risk?

## Features

| Area | What you get |
| --- | --- |
| Overview | Key figures, products at risk, sales against forecast |
| Forecast | Forecast band and model card (WAPE, bias, baseline) |
| Restock | Order list with the calculation behind each number, CSV export |
| Money at risk | Lost sales, lost margin and stuck cash |
| Stock health | Fast, healthy, slow and dead stock |
| Events | Eid and Pohela Boishakh calendar with measured uplift |
| Upload | CSV import with row-level errors in Bangla |
| Demo store | Sample storefront where an order lowers stock |

## Design principles

- Forecasts and risk figures come from the forecasting engine, not from a language model.
- The app says so when a model performs worse than the seasonal-naive baseline.
- Revenue at risk and stuck cash (at cost) are never added together.

## How it works

```mermaid
flowchart LR
  CSV[Sales CSV] --> Local[Browser engine]
  Local --> App[React app]
  Engine[Node.js forecast engine] --> Demo[Demo JSON]
  Demo --> App
  DB[(Supabase Postgres + Auth)] <--> App
  App --> AI[ask-ai Edge Function]
  AI --> Gemini[Google Gemini]
```

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, TanStack Query, Recharts
- **Backend:** Supabase (Postgres, Auth, Edge Functions) and a Node.js forecasting engine
- **AI assistant (optional):** Google Gemini through the `ask-ai` Edge Function
- **Hosting:** Vercel

## Getting started

You need Node.js (tested with 22) and a Supabase project.

```bash
git clone https://github.com/muaz568577-del/SMART-RESTOCK-AI.git
cd SMART-RESTOCK-AI
npm install
```

Create `.env.local` from `.env.example`:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-or-publishable-key>
VITE_DEMO_MODE=false
```

In the Supabase SQL Editor, run these files in order:

1. `supabase/schema.sql`
2. `supabase/phase1_foundation.sql`
3. `supabase/phase_auth_google.sql`
4. `supabase/docs_docs.sql` (only for the `/docs` module)

Then start the app:

```bash
npm run dev
```

Open http://127.0.0.1:5173. The `/app` dashboard requires sign-in.

For the AI assistant, deploy `supabase/functions/ask-ai` and set `GEMINI_API_KEY` as a Supabase secret.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `node --test backend/tests/*.test.mjs` | Run the engine tests |
| `npm run demo:data` | Regenerate the demo datasets |
| `npm run backend` | Start the local HTTP API |

## Project structure

```text
src/              React app: pages, components, client logic
backend/engine/   Forecast, backtest, restock and risk logic
backend/tests/    Engine tests
supabase/         SQL files and Edge Functions
data/demo/        Synthetic demo datasets
public/samples/   Sample CSV files
```

## CSV format

| Columns | Required |
| --- | --- |
| `date`, `product`, `qty` | Yes |
| `price`, `cost`, `stock`, `category` | No |

With less than 56 days of history, the app warns that advice is less reliable.

## Data and security

- Demo data is synthetic. It is not real shop data.
- Only the anon or publishable key belongs in the frontend.
- Never commit `.env.local`, a `service_role` key or a Gemini key.

## Author

**Muhtadi Alam Maaz** · [GitHub](https://github.com/muaz568577-del)
