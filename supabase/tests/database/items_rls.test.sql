-- Row Level Security for public.items (#23). Runs with `supabase test db` (pgTAP).
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

-- Two users; nothing here is a real person.
insert into auth.users (id, aud, role, email, instance_id) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@example.invalid', '00000000-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@example.invalid', '00000000-0000-0000-0000-000000000000');

select ok((select relrowsecurity from pg_class where oid = 'public.items'::regclass), 'RLS is on');
select is((select count(*)::int from pg_policies where tablename = 'items' and 'anon' = any(roles)), 0, 'no policy for anon');
select ok(not has_table_privilege('anon', 'public.items', 'select'), 'anon cannot read');
select ok(not has_table_privilege('authenticated', 'public.items', 'truncate'), 'clients cannot truncate (truncate skips RLS)');
select ok(not has_function_privilege('authenticated', 'public.remove_sign_in_method(uuid, text)', 'execute'), 'clients cannot remove sign-in methods');
-- Realtime (#40): items is published, and only signed-in users can filter it by owner.
select ok(exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'items'), 'items is in the realtime publication');
select ok(not has_column_privilege('anon', 'public.items', 'user_id', 'select'), 'anon cannot subscribe to items changes');

-- User A writes in the email and google spaces.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
insert into public.items (id, space, kind, data) values
  ('11111111-0000-4000-8000-000000000001', 'email', 'task', '{"title":"A email"}'),
  ('11111111-0000-4000-8000-000000000002', 'google', 'task', '{"title":"A google"}');
select is((select count(*)::int from public.items), 2, 'A sees own rows');
select throws_ok(
  $$insert into public.items (id, user_id, kind) values ('11111111-0000-4000-8000-000000000003', 'bbbbbbbb-0000-4000-8000-000000000002', 'task')$$,
  '42501', null, 'A cannot write a row owned by B');
select throws_ok(
  $$insert into public.items (id, space, kind) values ('11111111-0000-4000-8000-000000000004', 'facebook', 'task')$$,
  '23514', null, 'unknown space is rejected');
select throws_ok(
  $$insert into public.items (id, kind) values ('11111111-0000-4000-8000-000000000005', 'malware')$$,
  '23514', null, 'unknown kind is rejected');

-- User B sees and changes nothing of A.
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.items), 0, 'B cannot read A');
select is_empty($$update public.items set deleted = true returning id$$, 'B cannot update A');
select is_empty($$delete from public.items returning id$$, 'B cannot delete A');

-- Anonymous callers see nothing.
set local role anon;
select throws_ok($$select count(*) from public.items$$, '42501', null, 'anon is denied');

reset role;
select is((select count(*)::int from public.items where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and not deleted), 2, 'A rows are intact');

select * from finish();
rollback;
