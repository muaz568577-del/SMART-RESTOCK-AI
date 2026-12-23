-- DemandIQ Smart Restock — Auth migration (email + Google)
-- Run once in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Safe to run again. Works after phase1_foundation.sql; it also creates the
-- tables it needs if phase 1 was not run yet.
-- The frontend uses only the anon key and the signed-in user's session.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1) Profiles: one row per auth user (primary key = auth.users.id).
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2) Shops: one shop per auth user (unique owner_id).
--    setup_completed_at is null for a new user until the shop setup is saved.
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

alter table public.shops add column if not exists setup_completed_at timestamptz;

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
-- 3) Row Level Security: each user reads and changes only their own rows.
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

alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.shop_categories enable row level security;

drop policy if exists profiles_owner_select on public.profiles;
create policy profiles_owner_select on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists profiles_owner_insert on public.profiles;
create policy profiles_owner_insert on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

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

-- Keep updated_at fresh (shared helper, created by phase 1 too).
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists shops_touch_updated_at on public.shops;
create trigger shops_touch_updated_at before update on public.shops
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 4) New auth user -> one profile + one shop, never duplicated or overwritten.
--    Works for email sign-up and for the first Google sign-in.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), '')
    ),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
    )
  )
  on conflict (id) do nothing;

  v_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'shop_name', '')), '');
  if v_name is null then
    v_name := nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), '');
  end if;

  insert into public.shops (owner_id, name, shop_type)
  values (new.id, left(coalesce(v_name, 'My shop'), 120), 'supershop')
  on conflict (owner_id) do nothing;

  return new;
end $$;

revoke all on function public.handle_new_user_auth() from public;

drop trigger if exists on_auth_user_created_profile_shop on auth.users;
create trigger on_auth_user_created_profile_shop
  after insert on auth.users
  for each row execute function public.handle_new_user_auth();

-- Backfill users that already exist (safe: keeps existing rows as they are).
insert into public.profiles (id, email, full_name, avatar_url)
select
  u.id,
  u.email,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'name'), '')
  ),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'picture'), '')
  )
from auth.users u
on conflict (id) do nothing;

insert into public.shops (owner_id, name, shop_type)
select
  u.id,
  left(
    coalesce(
      nullif(trim(coalesce(u.raw_user_meta_data ->> 'shop_name', '')), ''),
      nullif(trim(split_part(coalesce(u.email, ''), '@', 1)), ''),
      'My shop'
    ),
    120
  ),
  'supershop'
from auth.users u
on conflict (owner_id) do nothing;
