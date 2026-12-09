-- Realtime sync (#40): devices get a push when one of their rows changes and then
-- run their normal pull. Realtime checks RLS with the subscriber's JWT for INSERT
-- and UPDATE, so each user only hears about their own rows.
-- Clients subscribe to INSERT and UPDATE only: DELETE events cannot be filtered
-- or checked against RLS, and the apps never hard-delete (deleted = true is an UPDATE).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'items'
  ) then
    alter publication supabase_realtime add table public.items;
  end if;
end $$;
