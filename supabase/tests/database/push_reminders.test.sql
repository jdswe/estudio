-- Reminders when closed (#41): own devices only, server state out of reach, sent once.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, aud, role, email, instance_id) values
  ('aaaaaaaa-0000-4000-8000-0000000000c1', 'authenticated', 'authenticated', 'ra@example.invalid', '00000000-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-4000-8000-0000000000c2', 'authenticated', 'authenticated', 'rb@example.invalid', '00000000-0000-0000-0000-000000000000');

select ok((select relrowsecurity from pg_class where oid = 'public.push_devices'::regclass), 'RLS is on for push_devices');
select ok(not has_schema_privilege('authenticated', 'private', 'usage'), 'signed-in users cannot use the private schema');
select ok(not has_function_privilege('authenticated', 'public.claim_reminder(uuid, text, text)', 'execute'), 'clients cannot claim reminders');
select ok(not has_function_privilege('authenticated', 'public.push_config_init(jsonb, text, text)', 'execute'), 'clients cannot set the push keys');
select is((select count(*)::int from cron.job where jobname = 'estudio-reminders'), 1, 'the reminder tick is scheduled');

select ok(public.claim_reminder('aaaaaaaa-0000-4000-8000-0000000000c1', 'email', 'c:x:2026-12-09:14:10'), 'a reminder is claimed the first time');
select ok(not public.claim_reminder('aaaaaaaa-0000-4000-8000-0000000000c1', 'email', 'c:x:2026-12-09:14:10'), 'and never again');

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-0000000000c1","role":"authenticated"}';
select lives_ok($$insert into public.push_devices (space, endpoint, p256dh, auth, tz, lang)
  values ('email', 'https://push.example.net/a', repeat('B', 87), repeat('x', 22), 'America/Bogota', 'es')$$, 'A subscribes a browser');
select throws_ok($$insert into public.push_devices (space, endpoint, p256dh, auth)
  values ('email', 'http://insecure.example.net/a', repeat('B', 87), repeat('x', 22))$$, '23514', null, 'only https endpoints');
select throws_ok($$insert into public.push_devices (user_id, space, endpoint, p256dh, auth)
  values ('bbbbbbbb-0000-4000-8000-0000000000c2', 'email', 'https://push.example.net/b', repeat('B', 87), repeat('x', 22))$$, '42501', null, 'A cannot subscribe for B');

set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-0000000000c2","role":"authenticated"}';
select is((select count(*)::int from public.push_devices), 0, 'B cannot see A''s browsers');
select is_empty($$delete from public.push_devices returning endpoint$$, 'B cannot remove A''s browsers');

select * from finish();
rollback;
