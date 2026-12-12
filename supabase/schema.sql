-- DemandIQ Smart Restock — Supabase schema (PRD v2.1, Part 9.4)
-- Run this in the Supabase SQL editor. The frontend uses only the anon key.

create extension if not exists pgcrypto;

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  name text not null,
  name_bn text,
  category text,
  store_type text not null check (store_type in ('supershop', 'onlineseller', 'small-business')),
  price numeric(12,2) not null check (price >= 0),
  cost numeric(12,2) not null check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  lead_time_days integer not null default 3 check (lead_time_days between 0 and 60),
  moq integer not null default 1,
  pack_size integer not null default 1,
  image_url text,
  created_at timestamptz default now()
);

create table if not exists sales (
  id bigint generated always as identity primary key,
  product_id uuid not null references products(id) on delete cascade,
  qty integer not null check (qty between 0 and 100000),
  unit_price numeric(12,2),
  sold_at date not null,
  channel text not null default 'import',
  created_at timestamptz default now()
);

create index if not exists sales_product_date_idx on sales (product_id, sold_at);

create table if not exists forecast_runs (
  id uuid primary key default gen_random_uuid(),
  store_type text,
  status text not null default 'running' check (status in ('running', 'success', 'failed')),
  model_version text,
  started_at timestamptz default now(),
  finished_at timestamptz,
  notes text
);

create table if not exists forecasts (
  run_id uuid references forecast_runs(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  date date not null,
  yhat numeric not null,
  lower numeric,
  upper numeric,
  model text not null,
  primary key (run_id, product_id, date)
);

create table if not exists recommendations (
  run_id uuid references forecast_runs(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  status text not null check (status in ('urgent', 'warn', 'ok')),
  stock_class text not null check (stock_class in ('fast', 'healthy', 'slow', 'dead')),
  days_of_cover numeric,
  reorder_qty integer not null default 0,
  reorder_by date,
  lost_sales_exposure numeric default 0,
  lost_margin numeric default 0,
  excess_cash numeric default 0,
  reason_bn text,
  reason_en text,
  inputs_json jsonb,
  primary key (run_id, product_id)
);

create table if not exists model_metrics (
  run_id uuid references forecast_runs(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  model text not null,
  wape numeric,
  bias numeric,
  baseline_wape numeric,
  n_folds integer,
  primary key (run_id, product_id)
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_bn text,
  start_date date not null,
  end_date date not null,
  uplift_pct numeric,
  n_observations integer default 0,
  created_at timestamptz default now()
);

create table if not exists upload_batches (
  id uuid primary key default gen_random_uuid(),
  store_type text,
  filename text,
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  created_at timestamptz default now()
);

create table if not exists csv_staging (
  batch_id uuid references upload_batches(id) on delete cascade,
  row_no integer,
  d date not null,
  product text not null,
  qty integer not null check (qty between 0 and 100000),
  price numeric,
  cost numeric,
  stock integer,
  category text
);

-- Views: the frontend only ever reads the latest successful run.
create or replace view latest_run with (security_invoker = true) as
select id from forecast_runs where status = 'success' order by finished_at desc limit 1;

create or replace view latest_recommendations with (security_invoker = true) as
select r.* from recommendations r join latest_run l on r.run_id = l.id;

create or replace view latest_forecasts with (security_invoker = true) as
select f.* from forecasts f join latest_run l on f.run_id = l.id;

create or replace view latest_metrics with (security_invoker = true) as
select m.* from model_metrics m join latest_run l on m.run_id = l.id;

-- Row Level Security: anon can read, and can only add a demo order.
alter table products enable row level security;
alter table sales enable row level security;
alter table forecast_runs enable row level security;
alter table forecasts enable row level security;
alter table recommendations enable row level security;
alter table model_metrics enable row level security;
alter table events enable row level security;
alter table upload_batches enable row level security;
alter table csv_staging enable row level security;

drop policy if exists anon_read_products on products;
create policy anon_read_products on products for select to anon using (true);
drop policy if exists anon_read_sales on sales;
create policy anon_read_sales on sales for select to anon using (true);
drop policy if exists anon_read_runs on forecast_runs;
create policy anon_read_runs on forecast_runs for select to anon using (true);
drop policy if exists anon_read_forecasts on forecasts;
create policy anon_read_forecasts on forecasts for select to anon using (true);
drop policy if exists anon_read_recs on recommendations;
create policy anon_read_recs on recommendations for select to anon using (true);
drop policy if exists anon_read_metrics on model_metrics;
create policy anon_read_metrics on model_metrics for select to anon using (true);
drop policy if exists anon_read_events on events;
create policy anon_read_events on events for select to anon using (true);

drop policy if exists anon_store_order on sales;
create policy anon_store_order on sales for insert to anon
with check (channel = 'demo_store' and qty between 1 and 20);

drop policy if exists anon_add_event on events;
create policy anon_add_event on events for insert to anon with check (true);

drop policy if exists anon_batch_insert on upload_batches;
create policy anon_batch_insert on upload_batches for insert to anon with check (true);
drop policy if exists anon_stage_insert on csv_staging;
create policy anon_stage_insert on csv_staging for insert to anon with check (true);

-- Demo order lowers stock.
create or replace function apply_sale_to_stock() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.channel = 'demo_store' then
    update products set stock = greatest(stock - new.qty, 0) where id = new.product_id;
  end if;
  return new;
end $$;

drop trigger if exists sales_decrement_stock on sales;
create trigger sales_decrement_stock after insert on sales
for each row execute function apply_sale_to_stock();

-- Seed events. Eid changes every year, so store the real dates.
insert into events (name, name_bn, start_date, end_date, uplift_pct, n_observations) values
  ('Eid al-Fitr 2025', 'ঈদুল ফিতর ২০২৫', '2025-03-31', '2025-04-02', null, 0),
  ('Pohela Boishakh 2025', 'পহেলা বৈশাখ ২০২৫', '2025-04-14', '2025-04-14', null, 0),
  ('Eid al-Fitr 2026', 'ঈদুল ফিতর ২০২৬', '2026-03-20', '2026-03-22', 47.6, 1),
  ('Pohela Boishakh 2026', 'পহেলা বৈশাখ ২০২৬', '2026-04-14', '2026-04-14', 12.4, 1),
  ('Eid al-Fitr 2027', 'ঈদুল ফিতর ২০২৭', '2027-03-10', '2027-03-12', null, 0)
on conflict do nothing;
