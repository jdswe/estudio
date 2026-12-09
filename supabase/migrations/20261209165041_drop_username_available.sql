-- Saving the profile is the availability check (unique index, error 23505), so no
-- security definer function is exposed to signed-in users (#17).
drop function if exists public.username_available(text);
