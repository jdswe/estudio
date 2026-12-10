-- #243: 16 KB per item (20261204165325) is too small for notebooks, whiteboards and the Bit chat,
-- which pass it in normal use; a rejected item then blocked every sync. Each item may now hold up
-- to 1 MB, and a per-person total of 100 MB keeps the abuse limit the old cap was for.
alter table public.items drop constraint items_data_size;
alter table public.items add constraint items_data_size check (pg_column_size(data) <= 1048576);

create or replace function public.items_quota_per_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  used bigint;
begin
  -- Everything this person stores except the row being written, which counts with its new size.
  select coalesce(sum(pg_column_size(i.data)), 0) into used
    from public.items i
   where i.user_id = new.user_id and not (i.space = new.space and i.id = new.id);
  if used + pg_column_size(new.data) > 104857600 then
    raise exception 'Storage limit reached for this user' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke execute on function public.items_quota_per_user() from public, anon, authenticated;

create trigger items_quota before insert or update of data on public.items
  for each row execute function public.items_quota_per_user();
