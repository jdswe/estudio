-- Least privilege (#23). The API only needs select/insert/update/delete, which RLS
-- checks row by row. TRUNCATE skips RLS entirely, so no client role may have it;
-- TRIGGER and REFERENCES are never needed by the apps.
revoke truncate, trigger, references on public.items from authenticated, anon;

-- Trigger functions run as part of the write; nobody needs to call them directly.
revoke execute on function public.items_touch() from public, anon, authenticated;
