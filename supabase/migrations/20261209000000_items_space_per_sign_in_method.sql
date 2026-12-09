-- Each sign-in method is its own account (#187).
-- Supabase links email, Google and GitHub sign-ins that share a verified email
-- into one auth user. Estudio keeps their data apart with a "space" per method:
-- every read, write and delete is scoped to the method the session started with.
-- RLS keeps every row restricted to its owner as before.

alter table public.items
  add column if not exists space text not null default 'email';

alter table public.items drop constraint if exists items_space_check;
alter table public.items
  add constraint items_space_check check (space in ('email', 'google', 'github'));

alter table public.items drop constraint if exists items_pkey;
alter table public.items add primary key (user_id, space, id);

drop index if exists public.items_user_updated_idx;
create index if not exists items_user_space_updated_idx
  on public.items (user_id, space, updated_at);

-- Removes one sign-in method from a user, for the delete-account function only.
-- For email it also clears the password, so the address can no longer sign in
-- with it. Returns how many methods the user still has.
create or replace function public.remove_sign_in_method(p_user uuid, p_method text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  remaining integer;
begin
  if p_method not in ('email', 'google', 'github') then
    raise exception 'unknown sign-in method %', p_method;
  end if;
  delete from auth.identities where user_id = p_user and provider = p_method;
  if p_method = 'email' then
    update auth.users set encrypted_password = '' where id = p_user;
  end if;
  select count(*) into remaining from auth.identities where user_id = p_user;
  if exists (select 1 from auth.users where id = p_user and coalesce(encrypted_password, '') <> '') then
    remaining := remaining + case when exists (select 1 from auth.identities where user_id = p_user and provider = 'email') then 0 else 1 end;
  end if;
  return remaining;
end;
$$;

revoke all on function public.remove_sign_in_method(uuid, text) from public, anon, authenticated;
grant execute on function public.remove_sign_in_method(uuid, text) to service_role;
