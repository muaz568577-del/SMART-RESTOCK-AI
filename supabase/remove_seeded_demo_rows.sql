-- Remove seeded demo rows from the legacy shared tables.
-- DO NOT RUN until you check this SQL.
-- Run in Supabase Dashboard -> SQL Editor -> New query -> Run.
--
-- What it deletes:
--   1. Seeded festival events from supabase/schema.sql.
--   2. Seeded forecast runs (demo-supershop, demo-onlineseller, demo-small-business).
--      This also deletes their forecasts, recommendations and model_metrics
--      through the existing "on delete cascade" foreign keys.
--   3. Seeded products with SKUs SS-%, ON-% and SM-%.
--      This also deletes their sales through the existing "on delete cascade".
--
-- It does not touch shops, profiles, shop_categories, shop_products,
-- shop_sales, shop_imports or shop_events (per-user data).

begin;

delete from public.events
where id in (
  'eid-2025-03',
  'boishakh-2025',
  'eid-2026-03',
  'boishakh-2026',
  'eid-2027-03'
);

delete from public.forecast_runs
where id like 'demo-%';

delete from public.products
where sku like 'SS-%'
   or sku like 'ON-%'
   or sku like 'SM-%';

commit;
