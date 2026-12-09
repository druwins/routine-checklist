-- School Routine Tracker — Shared Family Sync Schema (Supabase / Postgres)
-- Run this entire script once in your Supabase project:
-- Dashboard -> SQL Editor -> New query -> Paste & Run.
--
-- Security model:
-- * Direct table access is locked down via Row Level Security (no public table policies).
-- * All reads/writes go through SECURITY DEFINER RPC functions that require the exact
--   shared Family Code (stored only as a SHA-256 hash).
-- * Checkmarks are merged atomically per item by timestamp so both parents can check off
--   items at the same time (or offline) without overwriting each other.

create table if not exists public.routine_households (
  code_hash text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.routine_days (
  code_hash text not null references public.routine_households(code_hash) on delete cascade,
  date_key text not null check (date_key ~ '^\d{4}-\d{2}-\d{2}$'),
  bath_night boolean,
  bath_night_updated_at timestamptz,
  completed jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (code_hash, date_key)
);

create index if not exists routine_days_code_date_idx
  on public.routine_days (code_hash, date_key desc);

-- Lock down direct table access completely; clients only call the RPCs below.
alter table public.routine_households enable row level security;
alter table public.routine_days enable row level security;

revoke all on table public.routine_households from anon, authenticated;
revoke all on table public.routine_days from anon, authenticated;

-- Helper: normalize & hash a Family Code consistently
create or replace function public.routine_hash_code(p_code text)
returns text
language plpgsql
immutable
set search_path = public, pg_catalog
as $$
declare
  v_norm text;
begin
  v_norm := upper(regexp_replace(coalesce(p_code, ''), '\s+', '', 'g'));
  if length(v_norm) < 6 or length(v_norm) > 64 then
    raise exception 'INVALID_CODE';
  end if;
  return encode(sha256(convert_to(v_norm, 'UTF8')), 'hex');
end;
$$;

-- 1. Create a new household or verify an existing one before joining
create or replace function public.routine_connect_household(
  p_code text,
  p_create boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_hash text;
  v_exists boolean;
begin
  v_hash := public.routine_hash_code(p_code);

  select exists(
    select 1 from public.routine_households where code_hash = v_hash
  ) into v_exists;

  if p_create then
    if not v_exists then
      insert into public.routine_households (code_hash) values (v_hash)
      on conflict (code_hash) do nothing;
    end if;
    return jsonb_build_object('ok', true, 'created', not v_exists);
  end if;

  if not v_exists then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  return jsonb_build_object('ok', true, 'created', false);
exception
  when others then
    if sqlerrm = 'INVALID_CODE' then
      return jsonb_build_object('ok', false, 'error', 'invalid_code');
    end if;
    raise;
end;
$$;

-- 2. Fetch shared day records for a household (defaulting to the last 30 days)
create or replace function public.routine_fetch_days(
  p_code text,
  p_since text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_hash text;
  v_since text;
  v_days jsonb;
begin
  v_hash := public.routine_hash_code(p_code);

  if not exists(select 1 from public.routine_households where code_hash = v_hash) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if p_since is not null and p_since ~ '^\d{4}-\d{2}-\d{2}$' then
    v_since := p_since;
  else
    v_since := to_char((now() at time zone 'UTC') - interval '30 days', 'YYYY-MM-DD');
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'dateKey', d.date_key,
        'bathNight', d.bath_night,
        'bathNightUpdatedAt', d.bath_night_updated_at,
        'completed', d.completed,
        'updatedAt', d.updated_at
      )
      order by d.date_key asc
    ),
    '[]'::jsonb
  )
  into v_days
  from public.routine_days d
  where d.code_hash = v_hash
    and d.date_key >= v_since;

  return jsonb_build_object('ok', true, 'days', v_days);
exception
  when others then
    if sqlerrm = 'INVALID_CODE' then
      return jsonb_build_object('ok', false, 'error', 'invalid_code');
    end if;
    raise;
end;
$$;

-- 3. Atomically merge one or more checkmark updates (and/or bathNight) for a single day
create or replace function public.routine_merge_day(
  p_code text,
  p_date_key text,
  p_items jsonb default '{}'::jsonb,
  p_bath_night boolean default null,
  p_bath_night_updated_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_hash text;
  v_completed jsonb;
  v_bath_night boolean;
  v_bath_updated_at timestamptz;
  v_key text;
  v_val jsonb;
  v_existing jsonb;
  v_existing_at timestamptz;
  v_incoming_at timestamptz;
  v_clean jsonb;
  v_now timestamptz := now();
begin
  v_hash := public.routine_hash_code(p_code);

  if p_date_key is null or p_date_key !~ '^\d{4}-\d{2}-\d{2}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_date');
  end if;

  if not exists(select 1 from public.routine_households where code_hash = v_hash) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  insert into public.routine_days (code_hash, date_key)
  values (v_hash, p_date_key)
  on conflict (code_hash, date_key) do nothing;

  select d.completed, d.bath_night, d.bath_night_updated_at
  into v_completed, v_bath_night, v_bath_updated_at
  from public.routine_days d
  where d.code_hash = v_hash and d.date_key = p_date_key
  for update;

  v_completed := coalesce(v_completed, '{}'::jsonb);

  if p_items is not null and jsonb_typeof(p_items) = 'object' then
    for v_key, v_val in select * from jsonb_each(p_items) loop
      if length(v_key) = 0 or length(v_key) > 80 then
        continue;
      end if;

      if jsonb_typeof(v_val) <> 'object' then
        continue;
      end if;

      begin
        v_incoming_at := coalesce((v_val ->> 'at')::timestamptz, v_now);
      exception when others then
        v_incoming_at := v_now;
      end;

      v_existing := v_completed -> v_key;
      v_existing_at := null;
      if v_existing is not null and jsonb_typeof(v_existing) = 'object' and (v_existing ? 'at') then
        begin
          v_existing_at := (v_existing ->> 'at')::timestamptz;
        exception when others then
          v_existing_at := null;
        end;
      end if;

      if v_existing_at is null or v_incoming_at >= v_existing_at then
        v_clean := jsonb_build_object(
          'done', coalesce((v_val ->> 'done')::boolean, false),
          'by', left(trim(coalesce(v_val ->> 'by', '')), 32),
          'at', to_char(v_incoming_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
          'deviceId', left(coalesce(v_val ->> 'deviceId', ''), 64)
        );
        v_completed := jsonb_set(v_completed, array[v_key], v_clean, true);
      end if;
    end loop;
  end if;

  if p_bath_night is not null then
    v_incoming_at := coalesce(p_bath_night_updated_at, v_now);
    if v_bath_updated_at is null or v_incoming_at >= v_bath_updated_at then
      v_bath_night := p_bath_night;
      v_bath_updated_at := v_incoming_at;
    end if;
  end if;

  update public.routine_days
  set
    completed = v_completed,
    bath_night = v_bath_night,
    bath_night_updated_at = v_bath_updated_at,
    updated_at = v_now
  where code_hash = v_hash and date_key = p_date_key;

  update public.routine_households
  set updated_at = v_now
  where code_hash = v_hash;

  return jsonb_build_object(
    'ok', true,
    'day', jsonb_build_object(
      'dateKey', p_date_key,
      'bathNight', v_bath_night,
      'bathNightUpdatedAt', v_bath_updated_at,
      'completed', v_completed,
      'updatedAt', v_now
    )
  );
exception
  when others then
    if sqlerrm = 'INVALID_CODE' then
      return jsonb_build_object('ok', false, 'error', 'invalid_code');
    end if;
    raise;
end;
$$;

revoke all on function public.routine_hash_code(text) from public;
grant execute on function public.routine_connect_household(text, boolean) to anon, authenticated;
grant execute on function public.routine_fetch_days(text, text) to anon, authenticated;
grant execute on function public.routine_merge_day(text, text, jsonb, boolean, timestamptz) to anon, authenticated;
