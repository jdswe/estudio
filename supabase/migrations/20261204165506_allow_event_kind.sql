alter table public.items drop constraint items_kind_check;
alter table public.items add constraint items_kind_check check (kind in ('task','class','habit','session','setting','event'));
