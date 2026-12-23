-- DemandIQ Smart Restock — Phase 1 foundation
-- Run this once in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query -> Run).
-- It is safe to run again: tables, functions, triggers and policies are replaced or kept.
-- The frontend uses only the anon key and the signed-in user's session.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- One shop per signed-in user. This is the business row.
-- ---------------------------------------------------------------------------
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  shop_type text not null check (shop_type in ('supershop', 'online-seller', 'small-store', 'clothing')),
  settings jsonb not null default
    '{"lead_time_days":3,"review_days":7,"service_level":0.95,"cover_days":30,"horizon_days":30}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shop_categories (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (shop_id, name)
);

create index if not exists shop_categories_shop_idx on public.shop_categories (shop_id, position);

-- ---------------------------------------------------------------------------
-- Business-scoped data tables. Every row belongs to one shop.
-- Phase 2 (CSV save/edit/delete) writes to these tables.
-- ---------------------------------------------------------------------------
create table if not exists public.shop_products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  sku text not null,
  name text not null,
  name_bn text,
  category text,
  unit text not null default 'unit',
  price numeric(12, 2) not null default 0 check (price >= 0),
  cost numeric(12, 2) not null default 0 check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  lead_time_days integer not null default 3 check (lead_time_days between 0 and 60),
  moq integer not null default 1 check (moq >= 1),
  pack_size integer not null default 1 check (pack_size >= 1),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, sku)
);

create index if not exists shop_products_shop_idx on public.shop_products (shop_id);

create table if not exists public.shop_sales (
  id bigint generated always as identity primary key,
  shop_id uuid not null references public.shops(id) on delete cascade,
  product_id uuid not null references public.shop_products(id) on delete cascade,
  qty numeric(12, 2) not null check (qty >= 0),
  unit_price numeric(12, 2),
  sold_at date not null,
  channel text not null default 'import',
  created_at timestamptz not null default now()
);

create index if not exists shop_sales_shop_date_idx on public.shop_sales (shop_id, sold_at);
create index if not exists shop_sales_product_date_idx on public.shop_sales (product_id, sold_at);

create table if not exists public.shop_imports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  filename text not null,
  row_count integer not null default 0,
  accepted_count integer not null default 0,
  rejected_count integer not null default 0,
  status text not null default 'processed' check (status in ('processed', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists shop_imports_shop_idx on public.shop_imports (shop_id, created_at desc);

create table if not exists public.shop_events (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  name_bn text,
  start_date date not null,
  end_date date not null,
  uplift_pct numeric,
  n_observations integer not null default 0,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index if not exists shop_events_shop_idx on public.shop_events (shop_id, start_date);

-- ---------------------------------------------------------------------------
-- Row Level Security: a user sees and changes only their own business rows.
-- ---------------------------------------------------------------------------
create or replace function public.owns_shop(target_shop uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.shops s
    where s.id = target_shop and s.owner_id = auth.uid()
  );
$$;

revoke all on function public.owns_shop(uuid) from public;
grant execute on function public.owns_shop(uuid) to authenticated;

alter table public.shops enable row level security;
alter table public.shop_categories enable row level security;
alter table public.shop_products enable row level security;
alter table public.shop_sales enable row level security;
alter table public.shop_imports enable row level security;
alter table public.shop_events enable row level security;

drop policy if exists shops_owner_all on public.shops;
create policy shops_owner_all on public.shops
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists shop_categories_owner_all on public.shop_categories;
create policy shop_categories_owner_all on public.shop_categories
  for all to authenticated
  using (public.owns_shop(shop_id))
  with check (public.owns_shop(shop_id));

drop policy if exists shop_products_owner_all on public.shop_products;
create policy shop_products_owner_all on public.shop_products
  for all to authenticated
  using (public.owns_shop(shop_id))
  with check (public.owns_shop(shop_id));

drop policy if exists shop_sales_owner_all on public.shop_sales;
create policy shop_sales_owner_all on public.shop_sales
  for all to authenticated
  using (public.owns_shop(shop_id))
  with check (public.owns_shop(shop_id));

drop policy if exists shop_imports_owner_all on public.shop_imports;
create policy shop_imports_owner_all on public.shop_imports
  for all to authenticated
  using (public.owns_shop(shop_id))
  with check (public.owns_shop(shop_id));

drop policy if exists shop_events_owner_all on public.shop_events;
create policy shop_events_owner_all on public.shop_events
  for all to authenticated
  using (public.owns_shop(shop_id))
  with check (public.owns_shop(shop_id));

-- Keep updated_at fresh on shops and products.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists shops_touch_updated_at on public.shops;
create trigger shops_touch_updated_at before update on public.shops
  for each row execute function public.touch_updated_at();

drop trigger if exists shop_products_touch_updated_at on public.shop_products;
create trigger shop_products_touch_updated_at before update on public.shop_products
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- New auth user -> one shop row + default categories for the chosen shop type.
-- The client sends shop_name and shop_type in signUp options.data.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_shop()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_type text := coalesce(new.raw_user_meta_data ->> 'shop_type', 'supershop');
  v_name text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'shop_name', '')), '');
  v_shop uuid;
  v_cats text[];
begin
  if v_type not in ('supershop', 'online-seller', 'small-store', 'clothing') then
    v_type := 'supershop';
  end if;
  if v_name is null then
    v_name := split_part(coalesce(new.email, 'My shop'), '@', 1);
  end if;

  insert into public.shops (owner_id, name, shop_type)
  values (new.id, left(v_name, 120), v_type)
  on conflict (owner_id) do nothing
  returning id into v_shop;

  if v_shop is null then
    select id into v_shop from public.shops where owner_id = new.id;
  end if;

  v_cats := case v_type
    when 'supershop' then array['Rice & Grain', 'Oil & Ghee', 'Dairy & Eggs', 'Snacks', 'Beverages', 'Spices', 'Household', 'Personal Care']
    when 'online-seller' then array['Fashion', 'Cosmetics', 'Phone Accessories', 'Home', 'Stationery', 'Gadgets']
    when 'small-store' then array['Tea & Snacks', 'Stationery', 'Pharmacy', 'Grocery', 'Electronics', 'Hardware', 'Other']
    else array['Women''s Wear', 'Men''s Wear', 'Kids'' Wear', 'Panjabi & Kurta', 'Saree & Three Piece', 'Winter Wear', 'Accessories', 'Footwear']
  end;

  insert into public.shop_categories (shop_id, name, position)
  select v_shop, c, ord
  from unnest(v_cats) with ordinality as t(c, ord)
  on conflict (shop_id, name) do nothing;

  return new;
end $$;

revoke all on function public.handle_new_shop() from public;

drop trigger if exists on_auth_user_created_shop on auth.users;
create trigger on_auth_user_created_shop
  after insert on auth.users
  for each row execute function public.handle_new_shop();
