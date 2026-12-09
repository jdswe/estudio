-- Devices pull "rows changed since my last pull". If the client sets
-- updated_at, a row uploaded late (offline edits, a batch that failed)
-- keeps an old timestamp and the other devices never pull it.
-- The server now stamps every write, so the pull cursor is reliable.
create or replace function public.items_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists items_touch on public.items;
create trigger items_touch
  before insert or update on public.items
  for each row execute function public.items_touch();

-- One-time: make every existing row newer than any device's cursor
-- so all devices download the data they missed.
update public.items set updated_at = now();
