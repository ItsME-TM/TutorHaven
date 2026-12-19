-- Checks for public.record_seo_progress(). Everything runs in one transaction
-- that is rolled back, so it is safe on any database. Any failed check raises.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/tests/seo_progress_checks.sql

begin;

delete from public.seo_progress;

-- An empty directory still gets a row: counts are 0, averages and site numbers null.
select public.record_seo_progress('{}'::jsonb, date '2027-01-10');
do $$
declare r public.seo_progress;
begin
  select * into r from public.seo_progress where day = date '2027-01-09';
  if r.day is null then raise exception 'FAIL: no row for yesterday'; end if;
  if r.live_tutors <> 0 or r.profile_views <> 0 or r.searches <> 0 then
    raise exception 'FAIL: empty counts must be 0, got % % %', r.live_tutors, r.profile_views, r.searches;
  end if;
  if r.avg_completeness is not null or r.sitemap_urls is not null or r.homepage_status is not null
     or r.gsc_clicks is not null then
    raise exception 'FAIL: unmeasured values must be null';
  end if;
  if (select count(*) from public.seo_progress) <> 1 then
    raise exception 'FAIL: first run must write one row';
  end if;
end $$;

-- One live tutor with a subject and a town, activity inside and outside the day.
insert into auth.users (id, email) values ('44444444-4444-4444-8444-444444444444', 'seo@example.com');
insert into public.tutors (id, user_id, slug, display_name, status, faqs)
values ('55555555-5555-4555-8555-555555555555', '44444444-4444-4444-8444-444444444444',
        'seo-tutor', 'SEO Tutor', 'live', '[{"question": "Q?", "answer": "A."}]');
update public.tutors set published_at = timestamptz '2027-01-10 10:00+05:30'
where id = '55555555-5555-4555-8555-555555555555';
insert into public.tutor_subjects (tutor_id, subject_id, level_id)
values ('55555555-5555-4555-8555-555555555555', 1, 4);
insert into public.tutor_locations (tutor_id, town_id) values ('55555555-5555-4555-8555-555555555555', 1);

-- Colombo day 2027-01-10 runs from 2027-01-09 18:30 UTC to 2027-01-10 18:30 UTC.
insert into public.events (tutor_id, type, page, created_at) values
  ('55555555-5555-4555-8555-555555555555', 'view', 'profile', timestamptz '2027-01-10 00:10+05:30'),
  ('55555555-5555-4555-8555-555555555555', 'view', 'profile', timestamptz '2027-01-10 23:50+05:30'),
  ('55555555-5555-4555-8555-555555555555', 'view', 'listing', timestamptz '2027-01-10 12:00+05:30'),
  ('55555555-5555-4555-8555-555555555555', 'call', 'profile', timestamptz '2027-01-10 12:00+05:30'),
  ('55555555-5555-4555-8555-555555555555', 'whatsapp', 'profile', timestamptz '2027-01-10 12:00+05:30'),
  ('55555555-5555-4555-8555-555555555555', 'view', 'profile', timestamptz '2027-01-09 23:59+05:30'),
  ('55555555-5555-4555-8555-555555555555', 'view', 'profile', timestamptz '2027-01-11 00:00+05:30');
insert into public.search_demand (day, query, searches, result_count) values
  (date '2027-01-10', 'maths colombo', 3, 1),
  (date '2027-01-10', 'tamil kandy', 2, 0),
  (date '2027-01-09', 'old', 9, 0);
insert into public.reviews (tutor_id, reviewer_name, reviewer_relation, rating, body, status, created_at)
values ('55555555-5555-4555-8555-555555555555', 'Parent', 'parent', 5,
        'Very good teacher, clear lessons.', 'approved', timestamptz '2027-01-10 09:00+05:30');
insert into public.enquiries (tutor_id, parent_name, contact_phone, message, created_at)
values ('55555555-5555-4555-8555-555555555555', 'Parent', '0771234567',
        'Do you have space for my son?', timestamptz '2027-01-10 09:00+05:30');

-- Next run, with site numbers. Also checks that 2027-01-10 is written once.
select public.record_seo_progress(
  '{"sitemap_urls": 17, "sitemap_page_urls": 13, "sitemap_landing_urls": 0,
    "sitemap_tutor_urls": 4, "homepage_status": 200, "homepage_ms": 431,
    "robots_lists_sitemap": true}'::jsonb,
  date '2027-01-11');
do $$
declare r public.seo_progress;
begin
  select * into r from public.seo_progress where day = date '2027-01-10';
  if r.live_tutors <> 1 or r.live_with_faqs <> 1 or r.live_with_photo <> 0
     or r.subjects_with_tutors <> 1 or r.towns_with_tutors <> 1 or r.districts_with_tutors <> 1
     or r.approved_reviews_total <> 1 then
    raise exception 'FAIL: snapshot numbers wrong: %', row_to_json(r);
  end if;
  if r.new_live_tutors <> 1 or r.profile_views <> 2 or r.listing_views <> 1 or r.call_taps <> 1
     or r.whatsapp_taps <> 1 or r.enquiries <> 1 or r.new_reviews <> 1 then
    raise exception 'FAIL: day activity wrong (Colombo day edges): %', row_to_json(r);
  end if;
  if r.searches <> 5 or r.distinct_queries <> 2 or r.zero_result_searches <> 2 then
    raise exception 'FAIL: search numbers wrong: %', row_to_json(r);
  end if;
  if r.sitemap_urls <> 17 or r.sitemap_tutor_urls <> 4 or r.homepage_status <> 200
     or r.homepage_ms <> 431 or r.robots_lists_sitemap is not true or r.gsc_clicks is not null then
    raise exception 'FAIL: site numbers wrong: %', row_to_json(r);
  end if;
  if (select count(*) from public.seo_progress) <> 2 then
    raise exception 'FAIL: expected 2 rows';
  end if;
end $$;

-- Running again the same day refreshes the row instead of adding one.
select public.record_seo_progress('{}'::jsonb, date '2027-01-11');
do $$
begin
  if (select count(*) from public.seo_progress) <> 2 then
    raise exception 'FAIL: rerun must not add rows';
  end if;
  if (select sitemap_urls from public.seo_progress where day = date '2027-01-10') is not null then
    raise exception 'FAIL: rerun must refresh the row';
  end if;
end $$;

-- Skipped runs: four days later, the missing days are filled with activity only.
select public.record_seo_progress('{"homepage_status": 200}'::jsonb, date '2027-01-15');
do $$
begin
  if (select count(*) from public.seo_progress) <> 6 then
    raise exception 'FAIL: expected rows for every day, got %', (select count(*) from public.seo_progress);
  end if;
  if exists (select 1 from public.seo_progress where day in ('2027-01-11', '2027-01-12', '2027-01-13')
             and (live_tutors is not null or homepage_status is not null or profile_views is null
                  or note = '')) then
    raise exception 'FAIL: late days must have activity only and a note';
  end if;
  if (select profile_views from public.seo_progress where day = '2027-01-11') <> 1 then
    raise exception 'FAIL: late day activity wrong';
  end if;
  if (select live_tutors from public.seo_progress where day = '2027-01-14') <> 1
     or (select homepage_status from public.seo_progress where day = '2027-01-14') <> 200 then
    raise exception 'FAIL: yesterday must have the full row';
  end if;
end $$;

-- Gaps are filled for 14 days at most.
select public.record_seo_progress('{}'::jsonb, date '2027-03-01');
do $$
begin
  if (select count(*) from public.seo_progress where day > '2027-01-14') <> 14 then
    raise exception 'FAIL: gap fill must stop at 14 days';
  end if;
end $$;

-- Only admins can read the log; visitors and tutors can't, and nobody but the
-- owner can write it.
create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p_user::text, true),
         set_config('request.jwt.claim.role', 'authenticated', true);
$$;
select pg_temp.act_as('44444444-4444-4444-8444-444444444444');
set local role authenticated;
do $$
begin
  if (select count(*) from public.seo_progress) <> 0 then
    raise exception 'FAIL: a tutor must not read the SEO log';
  end if;
  begin
    perform public.record_seo_progress();
    raise exception 'FAIL: a tutor must not run record_seo_progress';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set local role anon;
do $$
begin
  begin
    perform count(*) from public.seo_progress;
    raise exception 'FAIL: anon must not read the SEO log';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

select 'seo_progress checks passed' as result;
rollback;
