-- Allow every item kind the apps write. A rejected kind fails the whole
-- sync batch, so nothing reaches the other devices.
alter table public.items drop constraint if exists items_kind_check;
alter table public.items add constraint items_kind_check check (kind in (
  'task', 'class', 'event', 'habit', 'session', 'setting',
  'project', 'folder', 'note', 'notebook', 'board', 'diagram', 'chat'
));
