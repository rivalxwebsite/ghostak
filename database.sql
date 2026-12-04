-- ============================================================================
-- GHOST — Complete & Additive Supabase PostgreSQL Schema + Saved Places Migration
-- ============================================================================
-- Safe to run on an existing GHOST Supabase project:
--   * Preserves all existing tables, users, profiles, live sessions & locations.
--   * Uses CREATE TABLE IF NOT EXISTS, ADD COLUMN IF NOT EXISTS, and idempotent
--     indexes, RLS policies, and SECURITY DEFINER functions.
--   * Adds Saved Places, Shareable Place Links (?place=<token>), Revocation,
--     and Privacy-preserving Public Destination Lookup.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. EXISTING CORE TABLES (Preserved & Idempotent)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  account_status text not null default 'active' check (account_status in ('active', 'disabled')),
  default_expiration text not null default 'until_stopped',
  notifications_enabled boolean not null default true,
  location_permission_status text not null default 'unknown',
  permission_updated_at timestamptz,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  share_token text unique not null,
  is_active boolean not null default true,
  status text not null default 'active' check (status in ('active', 'stopped', 'expired')),
  duration_preset text not null default 'until_stopped',
  device_platform text not null default 'web',
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  ended_at timestamptz,
  last_heartbeat_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.live_locations (
  session_id uuid primary key references public.live_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy double precision,
  speed double precision,
  heading double precision,
  location_label text,
  area_name text,
  city text,
  state text,
  country text,
  recorded_at timestamptz not null default now()
);

create index if not exists idx_live_sessions_user_active on public.live_sessions(user_id, is_active);
create index if not exists idx_live_sessions_token on public.live_sessions(share_token);

-- ----------------------------------------------------------------------------
-- 2. NEW TABLES: SAVED PLACES & SHAREABLE PLACE LINKS (Separate from Live Links)
-- ----------------------------------------------------------------------------
create table if not exists public.saved_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 400),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  address_label text,
  area_name text,
  city text,
  state text,
  country text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_places_user_created
  on public.saved_places(user_id, created_at desc);

create table if not exists public.place_shares (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.saved_places(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  share_token text not null unique check (char_length(share_token) >= 20),
  is_revoked boolean not null default false,
  expires_at timestamptz null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz null
);

-- At most one active share token per saved place at a time
create unique index if not exists idx_place_shares_one_active_per_place
  on public.place_shares(place_id)
  where (is_revoked = false);

create index if not exists idx_place_shares_token
  on public.place_shares(share_token);

create index if not exists idx_place_shares_user
  on public.place_shares(user_id);

-- Auto-maintain updated_at on saved_places
create or replace function public.touch_saved_place_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_touch_saved_places_updated_at on public.saved_places;
create trigger trg_touch_saved_places_updated_at
  before update on public.saved_places
  for each row
  execute function public.touch_saved_place_updated_at();

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY POLICIES
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.live_sessions enable row level security;
alter table public.live_locations enable row level security;
alter table public.saved_places enable row level security;
alter table public.place_shares enable row level security;

-- Profiles (owner read/insert/update)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Live sessions & live locations (owner only directly; viewers use RPC get_shared_location)
drop policy if exists "live_sessions_owner_all" on public.live_sessions;
create policy "live_sessions_owner_all" on public.live_sessions
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "live_locations_owner_all" on public.live_locations;
create policy "live_locations_owner_all" on public.live_locations
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Saved places: STRICTLY private to owner; public never queries this table directly
drop policy if exists "saved_places_owner_select" on public.saved_places;
create policy "saved_places_owner_select" on public.saved_places
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "saved_places_owner_insert" on public.saved_places;
create policy "saved_places_owner_insert" on public.saved_places
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "saved_places_owner_update" on public.saved_places;
create policy "saved_places_owner_update" on public.saved_places
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "saved_places_owner_delete" on public.saved_places;
create policy "saved_places_owner_delete" on public.saved_places
  for delete to authenticated
  using (auth.uid() = user_id);

-- Place shares: owner manages shares only for places they own
drop policy if exists "place_shares_owner_select" on public.place_shares;
create policy "place_shares_owner_select" on public.place_shares
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "place_shares_owner_insert" on public.place_shares;
create policy "place_shares_owner_insert" on public.place_shares
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.saved_places sp
      where sp.id = place_id and sp.user_id = auth.uid()
    )
  );

drop policy if exists "place_shares_owner_update" on public.place_shares;
create policy "place_shares_owner_update" on public.place_shares
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "place_shares_owner_delete" on public.place_shares;
create policy "place_shares_owner_delete" on public.place_shares
  for delete to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. EXISTING LIVE-SHARING & ADMIN FUNCTIONS (Preserved)
-- ----------------------------------------------------------------------------
create or replace function public.stop_my_live_session(p_session_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.live_sessions
     set is_active = false,
         status = 'stopped',
         ended_at = now()
   where user_id = auth.uid()
     and is_active = true
     and (p_session_id is null or id = p_session_id);
end;
$$;

create or replace function public.get_shared_location(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sess public.live_sessions%rowtype;
  v_prof public.profiles%rowtype;
  v_loc public.live_locations%rowtype;
begin
  if p_token is null or char_length(trim(p_token)) < 16 then
    return jsonb_build_object('status', 'invalid');
  end if;

  select * into v_sess
    from public.live_sessions
   where share_token = trim(p_token)
   limit 1;

  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;

  if v_sess.expires_at is not null and v_sess.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;

  if not v_sess.is_active or v_sess.status <> 'active' then
    return jsonb_build_object('status', case when v_sess.status = 'expired' then 'expired' else 'stopped' end);
  end if;

  select * into v_prof from public.profiles where id = v_sess.user_id limit 1;
  if v_prof.account_status = 'disabled' then
    return jsonb_build_object('status', 'stopped');
  end if;

  select * into v_loc from public.live_locations where session_id = v_sess.id limit 1;
  if not found then
    return jsonb_build_object(
      'status', 'waiting',
      'display_name', coalesce(v_prof.display_name, v_prof.username, 'Shared User'),
      'expires_at', v_sess.expires_at
    );
  end if;

  return jsonb_build_object(
    'status', 'active',
    'display_name', coalesce(v_prof.display_name, v_prof.username, 'Shared User'),
    'expires_at', v_sess.expires_at,
    'latitude', v_loc.latitude,
    'longitude', v_loc.longitude,
    'accuracy', v_loc.accuracy,
    'speed', v_loc.speed,
    'heading', v_loc.heading,
    'location_label', v_loc.location_label,
    'area_name', v_loc.area_name,
    'city', v_loc.city,
    'state', v_loc.state,
    'country', v_loc.country,
    'recorded_at', v_loc.recorded_at
  );
end;
$$;

create or replace function public.admin_get_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_total int;
  v_links int;
  v_sharers int;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'admin' then
    raise exception 'permission denied';
  end if;

  select count(*) into v_total from public.profiles;
  select count(*), count(distinct user_id)
    into v_links, v_sharers
    from public.live_sessions
   where is_active = true
     and (expires_at is null or expires_at > now());

  return jsonb_build_object(
    'total_accounts', v_total,
    'active_links', v_links,
    'active_sharers', v_sharers,
    'not_sharing_count', greatest(0, v_total - v_sharers)
  );
end;
$$;

create or replace function public.admin_list_users()
returns table (
  id uuid,
  username text,
  display_name text,
  role text,
  account_status text,
  created_at timestamptz,
  last_seen_at timestamptz,
  is_sharing boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  select p.role into v_role from public.profiles p where p.id = auth.uid();
  if v_role <> 'admin' then
    raise exception 'permission denied';
  end if;

  return query
  select
    p.id,
    p.username,
    p.display_name,
    p.role,
    p.account_status,
    p.created_at,
    p.last_seen_at,
    exists (
      select 1 from public.live_sessions s
      where s.user_id = p.id
        and s.is_active = true
        and (s.expires_at is null or s.expires_at > now())
    ) as is_sharing
  from public.profiles p
  order by p.created_at desc;
end;
$$;

create or replace function public.admin_set_account_status(p_target_user_id uuid, p_new_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'admin' then
    raise exception 'permission denied';
  end if;
  if p_new_status not in ('active', 'disabled') then
    raise exception 'invalid status';
  end if;
  update public.profiles set account_status = p_new_status where id = p_target_user_id;
  if p_new_status = 'disabled' then
    update public.live_sessions
       set is_active = false, status = 'stopped', ended_at = now()
     where user_id = p_target_user_id and is_active = true;
  end if;
end;
$$;

create or replace function public.admin_revoke_user_sessions(p_target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role <> 'admin' then
    raise exception 'permission denied';
  end if;
  update public.live_sessions
     set is_active = false, status = 'stopped', ended_at = now()
   where user_id = p_target_user_id and is_active = true;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. NEW SCOPED SAVED-PLACE SHARING FUNCTIONS
-- ----------------------------------------------------------------------------
-- Public visitor lookup: exposes ONLY the single shared destination's public info.
-- Never returns passwords, emails, owner IDs, or any other private saved places.
create or replace function public.get_shared_place(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_share public.place_shares%rowtype;
  v_place public.saved_places%rowtype;
  v_owner_status text;
begin
  if p_token is null or char_length(trim(p_token)) < 20 then
    return jsonb_build_object('status', 'invalid');
  end if;

  select * into v_share
    from public.place_shares
   where share_token = trim(p_token)
   limit 1;

  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;

  if v_share.is_revoked then
    return jsonb_build_object('status', 'revoked');
  end if;

  if v_share.expires_at is not null and v_share.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;

  select account_status into v_owner_status
    from public.profiles
   where id = v_share.user_id
   limit 1;

  if v_owner_status = 'disabled' then
    return jsonb_build_object('status', 'revoked');
  end if;

  select * into v_place
    from public.saved_places
   where id = v_share.place_id
   limit 1;

  if not found then
    return jsonb_build_object('status', 'deleted');
  end if;

  return jsonb_build_object(
    'status', 'active',
    'place_id', v_place.id,
    'name', v_place.name,
    'description', v_place.description,
    'latitude', v_place.latitude,
    'longitude', v_place.longitude,
    'address_label', v_place.address_label,
    'area_name', v_place.area_name,
    'city', v_place.city,
    'state', v_place.state,
    'country', v_place.country,
    'expires_at', v_share.expires_at,
    'created_at', v_place.created_at
  );
end;
$$;

-- Owner helper: ensure or regenerate an unpredictable active share link for a saved place
create or replace function public.ensure_place_share(
  p_place_id uuid,
  p_share_token text default null,
  p_expires_at timestamptz default null
)
returns public.place_shares
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.place_shares%rowtype;
  v_token text;
  v_created public.place_shares%rowtype;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  if not exists (
    select 1 from public.saved_places
    where id = p_place_id and user_id = auth.uid()
  ) then
    raise exception 'saved place not found or permission denied';
  end if;

  select * into v_existing
    from public.place_shares
   where place_id = p_place_id
     and user_id = auth.uid()
     and is_revoked = false
     and (expires_at is null or expires_at > now())
   limit 1;

  if found then
    return v_existing;
  end if;

  v_token := coalesce(
    nullif(trim(p_share_token), ''),
    replace(replace(encode(gen_random_bytes(24), 'base64'), '+', '-'), '/', '_')
  );
  v_token := regexp_replace(v_token, '=+$', '');

  insert into public.place_shares (place_id, user_id, share_token, is_revoked, expires_at)
  values (p_place_id, auth.uid(), v_token, false, p_expires_at)
  returning * into v_created;

  return v_created;
end;
$$;

create or replace function public.revoke_place_share(p_place_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  update public.place_shares
     set is_revoked = true,
         revoked_at = now()
   where place_id = p_place_id
     and user_id = auth.uid()
     and is_revoked = false;

  return found;
end;
$$;

-- Permissions
revoke all on function public.get_shared_location(text) from public;
grant execute on function public.get_shared_location(text) to anon, authenticated;

revoke all on function public.get_shared_place(text) from public;
grant execute on function public.get_shared_place(text) to anon, authenticated;

revoke all on function public.stop_my_live_session(uuid) from public;
grant execute on function public.stop_my_live_session(uuid) to authenticated;

revoke all on function public.ensure_place_share(uuid, text, timestamptz) from public;
grant execute on function public.ensure_place_share(uuid, text, timestamptz) to authenticated;

revoke all on function public.revoke_place_share(uuid) from public;
grant execute on function public.revoke_place_share(uuid) to authenticated;

revoke all on function public.admin_get_stats() from public;
grant execute on function public.admin_get_stats() to authenticated;

revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;

revoke all on function public.admin_set_account_status(uuid, text) from public;
grant execute on function public.admin_set_account_status(uuid, text) to authenticated;

revoke all on function public.admin_revoke_user_sessions(uuid) from public;
grant execute on function public.admin_revoke_user_sessions(uuid) to authenticated;
