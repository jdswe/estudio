-- Ids are generated on devices: scope uniqueness to the owner so one user
-- can never collide with (or probe for) another user's ids.
alter table public.items drop constraint items_pkey;
alter table public.items add primary key (user_id, id);
