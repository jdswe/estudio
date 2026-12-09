-- Estudio stores every user object (tasks, notes, events, ...) as one JSON row.
-- Only signed-in users can touch the table, and only their own rows.
create table public.items (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('task','class','habit','session','setting')),
  data jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);
create index items_user_updated_idx on public.items (user_id, updated_at);

alter table public.items enable row level security;

create policy "own rows select" on public.items for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "own rows insert" on public.items for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "own rows update" on public.items for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows delete" on public.items for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.items from anon;
grant select, insert, update, delete on public.items to authenticated;
