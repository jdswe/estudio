-- Anyone with an account can use the app, but only sees and edits their own rows.
-- "if exists": the temporary owner-only policies are not part of the public history.
drop policy if exists "owner select" on public.items;
drop policy if exists "owner insert" on public.items;
drop policy if exists "owner update" on public.items;
drop policy if exists "owner delete" on public.items;
drop policy if exists "own rows select" on public.items;
drop policy if exists "own rows insert" on public.items;
drop policy if exists "own rows update" on public.items;
drop policy if exists "own rows delete" on public.items;

create policy "own rows select" on public.items for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows insert" on public.items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows update" on public.items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows delete" on public.items for delete to authenticated using ((select auth.uid()) = user_id);

-- Abuse limits: each item at most 16 KB, at most 20 000 items per person.
alter table public.items add constraint items_data_size check (pg_column_size(data) <= 16384);

create or replace function public.items_limit_per_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.items where user_id = new.user_id) >= 20000 then
    raise exception 'Límite de elementos alcanzado para este usuario';
  end if;
  return new;
end $$;
revoke execute on function public.items_limit_per_user() from public, anon, authenticated;
create trigger items_limit before insert on public.items for each row execute function public.items_limit_per_user();
