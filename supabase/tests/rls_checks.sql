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

-- ---------- Enquiries, reviews and the verified badge ----------

-- Restore the profile (as the database owner, like an admin in the dashboard).
reset role;
update public.tutors set status = 'live' where slug = 'tutor-a';

-- The server inserts these with the service role.
insert into public.enquiries (tutor_id, parent_name, contact_phone, message)
select id, 'A parent', '0771234567', 'Do you have Saturday classes?' from public.tutors where slug = 'tutor-a';
insert into public.reviews (tutor_id, reviewer_name, reviewer_relation, rating, body, reviewer_contact)
select id, 'Kamal', 'parent', 5, 'Great teacher, my son improved a lot.', 'kamal@example.com'
from public.tutors where slug = 'tutor-a';
insert into public.reviews (tutor_id, reviewer_name, reviewer_relation, rating, body)
select id, 'Waiting', 'student', 1, 'This review is still waiting for an admin.'
from public.tutors where slug = 'tutor-a';

-- Admin approves one review.
select pg_temp.act_as('33333333-3333-4333-8333-333333333333');
set local role authenticated;
update public.reviews set status = 'approved', moderated_at = now() where reviewer_name = 'Kamal';
reset role;

-- Visitors see approved reviews only, never contacts, and cannot write directly.
select set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claim.role', 'anon', true);
set local role anon;
do $$
begin
  if exists (select 1 from public.enquiries) then
    raise exception 'FAIL: anon can read enquiries';
  end if;
  if exists (select 1 from public.reviews) then
    raise exception 'FAIL: anon can read the reviews table';
  end if;
  if (select count(*) from public.public_reviews) <> 1 then
    raise exception 'FAIL: public_reviews must show only the approved review';
  end if;
  begin
    insert into public.reviews (tutor_id, reviewer_name, reviewer_relation, rating, body, status)
    select tutor_id, 'Fake', 'parent', 5, 'Self-written five star review here.', 'approved'
    from public.public_reviews limit 1;
    raise exception 'FAIL: anon inserted a review';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.enquiries (tutor_id, parent_name, contact_phone, message)
    select tutor_id, 'Bot', '0770000000', 'Spam message from a bot' from public.public_reviews limit 1;
    raise exception 'FAIL: anon inserted an enquiry';
  exception when insufficient_privilege then null;
  end;
end $$;
do $$
begin
  perform reviewer_contact from public.public_reviews;
  raise exception 'FAIL: public_reviews exposes reviewer_contact';
exception when undefined_column then null;
end $$;
reset role;

-- The owner reads and files their enquiries, but cannot edit them or verify themselves.
select pg_temp.act_as('11111111-1111-4111-8111-111111111111');
set local role authenticated;
do $$
declare
  a_id uuid := (select id from public.tutors where slug = 'tutor-a');
begin
  if (select count(*) from public.enquiries) <> 1 then
    raise exception 'FAIL: owner cannot read own enquiry';
  end if;
  update public.enquiries set status = 'replied';
  if (select status from public.enquiries limit 1) <> 'replied' then
    raise exception 'FAIL: owner cannot mark an enquiry replied';
  end if;
  begin
    update public.enquiries set message = 'Rewritten by the tutor';
    raise exception 'FAIL: owner changed an enquiry message';
  exception when insufficient_privilege then null;
  end;
  if (select enquiries from public.tutor_stats(a_id, 30)) <> 1 then
    raise exception 'FAIL: tutor_stats does not count enquiries';
  end if;
  begin
    update public.tutors set verified_at = now() where id = a_id;
    raise exception 'FAIL: owner verified themselves';
  exception when insufficient_privilege then null;
  end;
  insert into public.verification_requests (tutor_id, doc_path, doc_kind)
  values (a_id, 'tutors/' || a_id || '/degree-1.pdf', 'degree');
  begin
    insert into public.verification_requests (tutor_id, doc_path, doc_kind, status)
    values (a_id, 'tutors/' || a_id || '/degree-2.pdf', 'degree', 'approved');
    raise exception 'FAIL: owner inserted an approved verification request';
  exception when insufficient_privilege then null;
  end;
  update public.verification_requests set status = 'approved';
  if (select status from public.verification_requests limit 1) <> 'pending' then
    raise exception 'FAIL: owner approved their own verification request';
  end if;
  if exists (select 1 from public.reviews) then
    raise exception 'FAIL: tutor can read raw reviews (with contacts)';
  end if;
end $$;
reset role;

-- Another tutor sees none of it.
select pg_temp.act_as('22222222-2222-4222-8222-222222222222');
set local role authenticated;
do $$
begin
  if exists (select 1 from public.enquiries) or exists (select 1 from public.verification_requests) then
    raise exception 'FAIL: other tutor can read enquiries or verification requests';
  end if;
  if (select enquiries from public.tutor_stats((select tutor_id from public.public_reviews limit 1), 30)) <> 0 then
    raise exception 'FAIL: other tutor can read enquiry stats';
  end if;
end $$;
reset role;

-- An admin approves the request and the badge appears.
select pg_temp.act_as('33333333-3333-4333-8333-333333333333');
set local role authenticated;
update public.verification_requests set status = 'approved', decided_at = now();
update public.tutors set verified_at = now() where slug = 'tutor-a';
do $$
begin
  if (select verified_at from public.tutors where slug = 'tutor-a') is null then
    raise exception 'FAIL: admin could not verify a tutor';
  end if;
end $$;
reset role;

-- Tutor-written FAQ: shape is checked, and editing a live FAQ flags a recheck.
update public.tutors set needs_recheck = false where slug = 'tutor-a';
select pg_temp.act_as('11111111-1111-4111-8111-111111111111');
set local role authenticated;
do $$
begin
  begin
    update public.tutors set faqs = '[{"question": "Only a question"}]' where slug = 'tutor-a';
    raise exception 'FAIL: malformed FAQ accepted';
  exception when check_violation then null;
  end;
  update public.tutors
    set faqs = '[{"question": "Do you give notes?", "answer": "Yes, every week."}]'
    where slug = 'tutor-a';
  if not (select needs_recheck from public.tutors where slug = 'tutor-a') then
    raise exception 'FAIL: live FAQ edit did not set needs_recheck';
  end if;
end $$;
reset role;

-- Search demand: written only through record_search by the service role, read only by admins.
set local role service_role;
select public.record_search('  A/L   Physics Kandy ', 0);
select public.record_search('a/l physics kandy', 2);
reset role;
do $$
begin
  if (select searches from public.search_demand where query = 'a/l physics kandy') <> 2 then
    raise exception 'FAIL: record_search did not merge repeated queries';
  end if;
end $$;
select pg_temp.act_as('11111111-1111-4111-8111-111111111111');
set local role authenticated;
do $$
begin
  if exists (select 1 from public.search_demand) then
    raise exception 'FAIL: tutor can read search demand';
  end if;
  begin
    perform public.record_search('spam', 0);
    raise exception 'FAIL: tutor can call record_search';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set local role anon;
do $$
begin
  if exists (select 1 from public.search_demand) then
    raise exception 'FAIL: anon can read search demand';
  end if;
end $$;
reset role;
select pg_temp.act_as('33333333-3333-4333-8333-333333333333');
set local role authenticated;
do $$
begin
  if (select searches from public.search_demand_30d where query = 'a/l physics kandy') <> 2 then
    raise exception 'FAIL: admin cannot read the search demand report';
  end if;
end $$;
reset role;

select 'All RLS checks passed' as result;
rollback;
