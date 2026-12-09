-- Reminders when Estudio is closed (#41).
-- Browsers subscribe to Web Push per device; a pg_cron tick calls the `reminders` Edge
-- Function every minute, which works out what is due and sends each reminder once.
-- Android schedules its reminders on the device and needs nothing here.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- One row per browser subscription of an account (user + sign-in method).
create table if not exists public.push_devices (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  space text not null check (space in ('email', 'google', 'github')),
  endpoint text not null check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) between 80 and 100),
  auth text not null check (length(auth) between 16 and 32),
  tz text not null default 'UTC' check (length(tz) <= 64),
  lang text not null default 'en' check (lang in ('en', 'es', 'pt')),
  updated_at timestamptz not null default now(),
  primary key (user_id, space, endpoint)
);

alter table public.push_devices enable row level security;
drop policy if exists "own devices select" on public.push_devices;
drop policy if exists "own devices insert" on public.push_devices;
drop policy if exists "own devices update" on public.push_devices;
drop policy if exists "own devices delete" on public.push_devices;
create policy "own devices select" on public.push_devices for select to authenticated using ((select auth.uid()) = user_id);
create policy "own devices insert" on public.push_devices for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own devices update" on public.push_devices for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own devices delete" on public.push_devices for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.push_devices from anon, authenticated;
grant select, insert, update, delete on public.push_devices to authenticated;

drop trigger if exists push_devices_touch on public.push_devices;
create trigger push_devices_touch before insert or update on public.push_devices
  for each row execute function public.items_touch();

-- At most 10 browsers per user, so one account cannot make the job send without limit.
create or replace function public.push_devices_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.push_devices where user_id = new.user_id) >= 10 then
    raise exception 'too many devices' using errcode = '23514';
  end if;
  return new;
end $$;
revoke execute on function public.push_devices_limit() from public, anon, authenticated;
drop trigger if exists push_devices_limit on public.push_devices;
create trigger push_devices_limit before insert on public.push_devices
  for each row execute function public.push_devices_limit();

-- Server-only state, in a schema the API does not expose and clients cannot use.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- The Web Push (VAPID) key pair and the token the cron job sends. The Edge Function
-- creates them on first use, so no person ever handles the private key.
create table if not exists private.push_config (
  id boolean primary key default true check (id),
  vapid jsonb not null,
  cron_token text not null,
  function_url text not null,
  created_at timestamptz not null default now()
);

-- Which reminders went out, so each is sent once even if ticks overlap.
create table if not exists private.reminders_sent (
  user_id uuid not null,
  space text not null,
  key text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, space, key)
);

-- The Edge Function reaches the private schema only through these, as service_role.
create or replace function public.push_config_init(p_vapid jsonb, p_token text, p_url text)
returns jsonb language sql security definer set search_path = '' as $$
  insert into private.push_config (vapid, cron_token, function_url) values (p_vapid, p_token, p_url)
  on conflict (id) do nothing;
  select jsonb_build_object('vapid', vapid, 'cron_token', cron_token) from private.push_config;
$$;

create or replace function public.claim_reminder(p_user uuid, p_space text, p_key text)
returns boolean language sql security definer set search_path = '' as $$
  with ins as (
    insert into private.reminders_sent (user_id, space, key) values (p_user, p_space, p_key)
    on conflict do nothing returning 1
  ) select exists (select 1 from ins);
$$;

revoke execute on function public.push_config_init(jsonb, text, text) from public, anon, authenticated;
revoke execute on function public.claim_reminder(uuid, text, text) from public, anon, authenticated;
grant execute on function public.push_config_init(jsonb, text, text) to service_role;
grant execute on function public.claim_reminder(uuid, text, text) to service_role;

-- The tick: forget old sends and wake the function. Does nothing until the function has
-- set itself up, so a fresh or local database makes no calls.
create or replace function private.tick_reminders() returns void
language plpgsql security definer set search_path = '' as $$
declare cfg private.push_config;
begin
  delete from private.reminders_sent where sent_at < now() - interval '3 days';
  select * into cfg from private.push_config;
  if cfg is null or not exists (select 1 from public.push_devices) then return; end if;
  perform net.http_post(
    url := cfg.function_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-token', cfg.cron_token),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
end $$;
revoke execute on function private.tick_reminders() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'estudio-reminders';
select cron.schedule('estudio-reminders', '* * * * *', 'select private.tick_reminders()');
