-- Profiles (#17): a unique username and a private photo per Estudio account.
-- An account is a user + sign-in method (space), as for items (#187).
-- The display name stays in the synced "setting" item; only what must be unique
-- across users lives here.

create table if not exists public.profiles (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  space text not null check (space in ('email', 'google', 'github')),
  -- 3 to 20 of a-z, 0-9 and _; stored lowercase so "Ana" and "ana" cannot both exist.
  username text not null check (username ~ '^[a-z0-9_]{3,20}$'),
  updated_at timestamptz not null default now(),
  primary key (user_id, space),
  constraint profiles_username_reserved check (username not in (
    'admin', 'administrator', 'root', 'system', 'support', 'help', 'staff', 'moderator',
    'estudio', 'bit', 'api', 'null', 'undefined', 'me', 'you', 'anonymous', 'guest'
  ))
);
create unique index if not exists profiles_username_key on public.profiles (username);

alter table public.profiles enable row level security;

drop policy if exists "own profile select" on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
drop policy if exists "own profile delete" on public.profiles;
create policy "own profile select" on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "own profile insert" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "own profile update" on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own profile delete" on public.profiles for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.profiles from anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before insert or update on public.profiles
  for each row execute function public.items_touch();

-- Whether a username can be taken. Users cannot read other profiles, so this is
-- the only way to check; it answers yes or no and reveals nothing else.
-- (Dropped right after by 20261209165041: saving the profile is the check.)
create or replace function public.username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_username ~ '^[a-z0-9_]{3,20}$'
     and p_username not in ('admin', 'administrator', 'root', 'system', 'support', 'help', 'staff', 'moderator',
                            'estudio', 'bit', 'api', 'null', 'undefined', 'me', 'you', 'anonymous', 'guest')
     and not exists (select 1 from public.profiles p where p.username = p_username);
$$;
revoke all on function public.username_available(text) from public, anon, authenticated;
grant execute on function public.username_available(text) to authenticated;

-- Photos: private bucket, small images only. Each user reads and writes only the
-- folder named after their user id: <user id>/<space>.webp
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 262144, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "own avatar read" on storage.objects;
drop policy if exists "own avatar insert" on storage.objects;
drop policy if exists "own avatar update" on storage.objects;
drop policy if exists "own avatar delete" on storage.objects;
create policy "own avatar read" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own avatar insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own avatar update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own avatar delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
