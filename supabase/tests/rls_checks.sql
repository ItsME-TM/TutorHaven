-- RLS and trigger checks. Everything runs in one transaction that is rolled
-- back at the end, so it is safe to run against any database (local or the
-- Supabase SQL editor). Any failed check raises an exception.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_checks.sql

begin;

-- Two tutors and one admin.
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'b@example.com'),
  ('33333333-3333-4333-8333-333333333333', 'admin@example.com');
update public.profiles set role = 'admin' where id = '33333333-3333-4333-8333-333333333333';

-- Helper to act as a signed-in user.
create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p_user::text, true),
         set_config('request.jwt.claim.role', 'authenticated', true);
$$;

-- Tutor A creates a profile and tries to make it live directly.
select pg_temp.act_as('11111111-1111-4111-8111-111111111111');
set local role authenticated;
insert into public.tutors (user_id, slug, display_name, status, plan_code)
values ('11111111-1111-4111-8111-111111111111', 'tutor-a', 'Tutor A', 'live', 'pro');
do $$
begin
  if (select status from public.tutors where slug = 'tutor-a') <> 'draft' then
    raise exception 'FAIL: insert must force status draft';
  end if;
  if (select plan_code from public.tutors where slug = 'tutor-a') <> 'free' then
    raise exception 'FAIL: insert must force plan free';
  end if;
end $$;

insert into public.tutor_subjects (tutor_id, subject_id, level_id)
select id, 1, 4 from public.tutors where slug = 'tutor-a';
insert into public.tutor_locations (tutor_id, town_id, address_line)
select id, 1, '12 Secret Lane' from public.tutors where slug = 'tutor-a';

-- Owner cannot set themselves live, but can submit for review.
do $$
begin
  begin
    update public.tutors set status = 'live' where slug = 'tutor-a';
    raise exception 'FAIL: owner set status live';
  exception when insufficient_privilege then null;
  end;
  update public.tutors set status = 'pending' where slug = 'tutor-a';
  if (select status from public.tutors where slug = 'tutor-a') <> 'pending' then
    raise exception 'FAIL: owner could not submit for review';
  end if;
  if (select completeness from public.tutors where slug = 'tutor-a') < 30 then
    raise exception 'FAIL: completeness not computed';
  end if;
end $$;
reset role;

-- Tutor B cannot see or change A's draft.
select pg_temp.act_as('22222222-2222-4222-8222-222222222222');
set local role authenticated;
do $$
begin
  if exists (select 1 from public.tutors where slug = 'tutor-a') then
    raise exception 'FAIL: other tutor can read a non-live profile';
  end if;
  update public.tutors set display_name = 'Hacked' where slug = 'tutor-a';
  if exists (select 1 from public.tutor_subjects) then
    raise exception 'FAIL: other tutor can read subjects of a non-live profile';
  end if;
  begin
    insert into public.tutor_subjects (tutor_id, subject_id, level_id)
    select id, 2, 4 from public.tutors where slug = 'tutor-a';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Admin approves.
select pg_temp.act_as('33333333-3333-4333-8333-333333333333');
set local role authenticated;
update public.tutors set status = 'live' where slug = 'tutor-a';
reset role;

do $$
begin
  if (select display_name from public.tutors where slug = 'tutor-a') <> 'Tutor A' then
    raise exception 'FAIL: other tutor changed a profile';
  end if;
  if (select published_at from public.tutors where slug = 'tutor-a') is null then
    raise exception 'FAIL: published_at not set on approval';
  end if;
end $$;

-- Anonymous visitors see the live profile but never the private address.
select set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'anon', true);
set local role anon;
do $$
begin
  if not exists (select 1 from public.tutors where slug = 'tutor-a') then
    raise exception 'FAIL: live tutor not public';
  end if;
  if exists (select 1 from public.tutor_locations) then
    raise exception 'FAIL: anon can read tutor_locations directly';
  end if;
  if (select address_line from public.public_tutor_locations limit 1) is not null then
    raise exception 'FAIL: address leaked through public view';
  end if;
  if exists (select 1 from public.reports) or exists (select 1 from public.events) then
    raise exception 'FAIL: anon can read reports or events';
  end if;
end $$;
reset role;

-- Edits by the owner to a live profile's bio put it on the recheck list.
select pg_temp.act_as('11111111-1111-4111-8111-111111111111');
set local role authenticated;
update public.tutors set bio = 'A new bio' where slug = 'tutor-a';
do $$
begin
  if not (select needs_recheck from public.tutors where slug = 'tutor-a') then
    raise exception 'FAIL: live bio edit did not set needs_recheck';
  end if;
  begin
    update public.tutors set slug = 'renamed' where slug = 'tutor-a';
    raise exception 'FAIL: slug changed after publish';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Three reports hide the profile.
insert into public.reports (tutor_id, reason)
select id, 'spam' from public.tutors, generate_series(1, 3) where slug = 'tutor-a';
do $$
begin
  if (select status from public.tutors where slug = 'tutor-a') <> 'suspended' then
    raise exception 'FAIL: 3 reports did not hide the profile';
  end if;
end $$;

select 'All RLS checks passed' as result;
rollback;
