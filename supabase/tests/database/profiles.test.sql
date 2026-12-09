-- Profiles and avatars (#17): unique usernames, own rows only, private photos.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, aud, role, email, instance_id) values
  ('aaaaaaaa-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'pa@example.invalid', '00000000-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-4000-8000-0000000000b2', 'authenticated', 'authenticated', 'pb@example.invalid', '00000000-0000-0000-0000-000000000000');

select ok((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass), 'RLS is on for profiles');
select ok(not has_table_privilege('anon', 'public.profiles', 'select'), 'anon cannot read profiles');
select ok((select not public from storage.buckets where id = 'avatars'), 'the avatars bucket is private');
select is((select count(*)::int from pg_proc where proname = 'username_available'), 0, 'no security definer availability function');

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-0000000000a1","role":"authenticated"}';
select lives_ok($$insert into public.profiles (space, username) values ('email', 'ana_1')$$, 'A takes a username');
select throws_ok($$insert into public.profiles (space, username) values ('google', 'Ana Bad')$$, '23514', null, 'invalid username is rejected');
select throws_ok($$insert into public.profiles (space, username) values ('google', 'admin')$$, '23514', null, 'reserved username is rejected');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('avatars', 'aaaaaaaa-0000-4000-8000-0000000000a1/email.webp')$$, 'A uploads to own folder');

set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-0000000000b2","role":"authenticated"}';
select throws_ok($$insert into public.profiles (space, username) values ('email', 'ana_1')$$, '23505', null, 'a taken username is rejected');
select is((select count(*)::int from public.profiles), 0, 'B cannot read A''s profile');
select is_empty($$update public.profiles set username = 'stolen' returning user_id$$, 'B cannot change A''s profile');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 0, 'B cannot see A''s photo');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('avatars', 'aaaaaaaa-0000-4000-8000-0000000000a1/google.webp')$$, '42501', null, 'B cannot write into A''s folder');

select * from finish();
rollback;
