-- Live /docs module: access control, scheduled publishing, versioned content, analytics and admins.
-- Run this whole file in Supabase → SQL Editor. It is safe to run again.
--
-- After running it:
--   1. Open /docs/admin, create the first admin account and claim super admin.
--   2. The default public window is 10 June 00:00 → 14 June 23:59 (Asia/Dhaka) for the next occurrence.
--   3. Use "Open now" or edit the window to publish immediately.
--
-- Security model:
--   * anon can read docs_settings (needed to show the gate) and docs_content only while docs_is_open().
--   * authenticated admins (rows in docs_admins) can read drafts, versions, analytics and write settings/content.
--   * only super_admin can grant or revoke admins, through security-definer functions.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ Tables
create table if not exists public.docs_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.docs_settings (
  id text primary key default 'main' check (id = 'main'),
  mode text not null default 'scheduled' check (mode in ('on', 'off', 'scheduled')),
  start_at timestamptz not null,
  end_at timestamptz not null,
  updated_at timestamptz not null default now(),
  updated_by text,
  check (end_at > start_at)
);

create table if not exists public.docs_content (
  id text primary key default 'main' check (id = 'main'),
  draft jsonb,
  published jsonb,
  version integer not null default 0 check (version >= 0),
  draft_updated_at timestamptz,
  draft_updated_by text,
  published_at timestamptz,
  published_by text,
  updated_at timestamptz not null default now()
);

create table if not exists public.docs_versions (
  id bigint generated always as identity primary key,
  doc_id text not null default 'main' references public.docs_content(id) on delete cascade,
  version integer not null check (version > 0),
  content jsonb not null,
  note text,
  published_at timestamptz not null default now(),
  published_by text,
  unique (doc_id, version)
);

create table if not exists public.docs_analytics (
  id bigint generated always as identity primary key,
  event text not null check (event in ('page_view', 'section_view', 'export_md', 'export_pdf', 'share', 'admin_login')),
  section_id text,
  path text,
  session_id text not null,
  created_at timestamptz not null default now()
);

create index if not exists docs_analytics_created_idx on public.docs_analytics (created_at desc);
create index if not exists docs_analytics_event_idx on public.docs_analytics (event);

-- ------------------------------------------------------------------ Functions
-- True while the public may read docs_content. Security definer so policies can
-- call it without recursing into docs_settings RLS.
create or replace function public.docs_is_open()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.docs_settings s
    where s.id = 'main'
      and (
        s.mode = 'on'
        or (s.mode = 'scheduled' and now() >= s.start_at and now() <= s.end_at)
      )
  );
$$;

-- Current user's docs role, or null when the user is not a docs admin.
create or replace function public.docs_admin_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select a.role from public.docs_admins a where a.user_id = auth.uid() limit 1;
$$;

-- Bootstrap: the first signed-in user becomes super_admin while the table is empty.
create or replace function public.docs_claim_admin()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;

  perform pg_advisory_xact_lock(918273645);

  select a.role into v_role from public.docs_admins a where a.user_id = auth.uid();
  if v_role is not null then
    return v_role;
  end if;

  if exists (select 1 from public.docs_admins) then
    raise exception 'Admin access is already configured. Ask a super admin to add your account.';
  end if;

  insert into public.docs_admins (user_id, email, role)
  values (auth.uid(), coalesce(nullif(auth.jwt() ->> 'email', ''), 'admin'), 'super_admin');

  return 'super_admin';
end;
$$;

create or replace function public.docs_list_admins()
returns table (
  admin_user_id uuid,
  admin_email text,
  admin_role text,
  admin_created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if public.docs_admin_role() is null then
    raise exception 'Admin access required.';
  end if;

  return query
    select a.user_id, a.email, a.role, a.created_at
    from public.docs_admins a
    order by a.created_at asc;
end;
$$;

create or replace function public.docs_grant_admin(target_email text, new_role text default 'admin')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
  v_current text;
  v_super_count integer;
begin
  if public.docs_admin_role() is distinct from 'super_admin' then
    raise exception 'Super admin access required.';
  end if;

  if new_role not in ('admin', 'super_admin') then
    raise exception 'Invalid role. Use admin or super_admin.';
  end if;

  select u.id into v_target
  from auth.users u
  where lower(u.email) = lower(trim(target_email))
  limit 1;

  if v_target is null then
    raise exception 'No signed-up account uses that email. Ask the person to sign in once first.';
  end if;

  select a.role into v_current from public.docs_admins a where a.user_id = v_target;

  if v_current = 'super_admin' and new_role <> 'super_admin' then
    select count(*) into v_super_count from public.docs_admins a where a.role = 'super_admin';
    if v_super_count <= 1 then
      raise exception 'At least one super admin is required.';
    end if;
  end if;

  insert into public.docs_admins (user_id, email, role)
  select u.id, u.email, new_role from auth.users u where u.id = v_target
  on conflict (user_id) do update
    set email = excluded.email,
        role = excluded.role;
end;
$$;

create or replace function public.docs_revoke_admin(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current text;
  v_super_count integer;
begin
  if public.docs_admin_role() is distinct from 'super_admin' then
    raise exception 'Super admin access required.';
  end if;

  select a.role into v_current from public.docs_admins a where a.user_id = target_user_id;
  if v_current is null then
    return;
  end if;

  if v_current = 'super_admin' then
    select count(*) into v_super_count from public.docs_admins a where a.role = 'super_admin';
    if v_super_count <= 1 then
      raise exception 'At least one super admin is required.';
    end if;
  end if;

  delete from public.docs_admins a where a.user_id = target_user_id;
end;
$$;

-- Function privileges. Gate helpers are callable by anon because RLS policies use them.
grant execute on function public.docs_is_open() to anon, authenticated;
grant execute on function public.docs_admin_role() to anon, authenticated;

revoke all on function public.docs_claim_admin() from public, anon;
grant execute on function public.docs_claim_admin() to authenticated;

revoke all on function public.docs_list_admins() from public, anon;
grant execute on function public.docs_list_admins() to authenticated;

revoke all on function public.docs_grant_admin(text, text) from public, anon;
grant execute on function public.docs_grant_admin(text, text) to authenticated;

revoke all on function public.docs_revoke_admin(uuid) from public, anon;
grant execute on function public.docs_revoke_admin(uuid) to authenticated;

-- Aggregate-only public counters for the live docs page. No rows or session ids are exposed.
create or replace function public.docs_public_stats()
returns table (view_count bigint, session_count bigint, export_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    count(*) filter (where event = 'page_view') as view_count,
    count(distinct session_id) as session_count,
    count(*) filter (where event in ('export_md', 'export_pdf')) as export_count
  from public.docs_analytics;
$$;

revoke all on function public.docs_public_stats() from public;
grant execute on function public.docs_public_stats() to anon, authenticated;

-- ------------------------------------------------------------------ Row Level Security
alter table public.docs_admins enable row level security;
alter table public.docs_settings enable row level security;
alter table public.docs_content enable row level security;
alter table public.docs_versions enable row level security;
alter table public.docs_analytics enable row level security;

-- Admins: admins may read the list; writes happen only through the RPCs above.
drop policy if exists docs_admins_read on public.docs_admins;
create policy docs_admins_read on public.docs_admins
  for select to authenticated
  using (public.docs_admin_role() is not null);

-- Settings: public needs mode and window to show the gate; only admins write.
drop policy if exists docs_settings_public_read on public.docs_settings;
create policy docs_settings_public_read on public.docs_settings
  for select to anon, authenticated
  using (true);

drop policy if exists docs_settings_admin_write on public.docs_settings;
create policy docs_settings_admin_write on public.docs_settings
  for all to authenticated
  using (public.docs_admin_role() is not null)
  with check (public.docs_admin_role() is not null);

-- Content: anon reads the published row only while the public window is open.
drop policy if exists docs_content_public_read on public.docs_content;
create policy docs_content_public_read on public.docs_content
  for select to anon, authenticated
  using (public.docs_is_open() or public.docs_admin_role() is not null);

drop policy if exists docs_content_admin_write on public.docs_content;
create policy docs_content_admin_write on public.docs_content
  for all to authenticated
  using (public.docs_admin_role() is not null)
  with check (public.docs_admin_role() is not null);

-- Versions: admin only.
drop policy if exists docs_versions_admin_all on public.docs_versions;
create policy docs_versions_admin_all on public.docs_versions
  for all to authenticated
  using (public.docs_admin_role() is not null)
  with check (public.docs_admin_role() is not null);

-- Analytics: anyone visiting an open docs page may append an event; admins read.
drop policy if exists docs_analytics_public_insert on public.docs_analytics;
create policy docs_analytics_public_insert on public.docs_analytics
  for insert to anon, authenticated
  with check (event in ('page_view', 'section_view', 'export_md', 'export_pdf', 'share', 'admin_login'));

drop policy if exists docs_analytics_admin_read on public.docs_analytics;
create policy docs_analytics_admin_read on public.docs_analytics
  for select to authenticated
  using (public.docs_admin_role() is not null);

-- ------------------------------------------------------------------ Defaults
do $$
declare
  v_year integer;
  v_start timestamptz;
  v_end timestamptz;
begin
  if not exists (select 1 from public.docs_settings where id = 'main') then
    v_year := extract(year from now() at time zone 'Asia/Dhaka')::integer;
    v_start := make_timestamptz(v_year, 6, 10, 0, 0, 0, 'Asia/Dhaka');
    v_end := make_timestamptz(v_year, 6, 14, 23, 59, 0, 'Asia/Dhaka');

    -- After 14 June 23:59, the default points at next year's window.
    if now() > v_end then
      v_start := make_timestamptz(v_year + 1, 6, 10, 0, 0, 0, 'Asia/Dhaka');
      v_end := make_timestamptz(v_year + 1, 6, 14, 23, 59, 0, 'Asia/Dhaka');
    end if;

    insert into public.docs_settings (id, mode, start_at, end_at, updated_by, updated_at)
    values ('main', 'scheduled', v_start, v_end, 'system default', now());
  end if;

  -- Empty content means "use the built-in default deck and documentation".
  insert into public.docs_content (id, draft, published, version)
  values ('main', null, null, 0)
  on conflict (id) do nothing;
end;
$$;

notify pgrst, 'reload schema';
