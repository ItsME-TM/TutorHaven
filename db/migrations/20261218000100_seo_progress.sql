-- Daily SEO progress log. One row per day (a Colombo calendar day), written by
-- the "SEO progress log" GitHub Actions workflow shortly after midnight Colombo
-- time through record_seo_progress(). Nothing in the app writes here.
--
-- Zero means "measured, and there were none". Null means "could not be
-- measured" (the site check failed, the day was filled in late, or the source
-- is not connected yet, like Google Search Console).

create table public.seo_progress (
  day date primary key,
  recorded_at timestamptz not null default now(),

  -- Directory size at the time of the run (null on days filled in late).
  live_tutors integer,
  avg_completeness numeric(5, 1),
  live_with_photo integer,
  live_with_faqs integer,
  subjects_with_tutors integer,
  towns_with_tutors integer,
  districts_with_tutors integer,
  approved_reviews_total integer,

  -- What happened during the day.
  new_live_tutors integer,
  profile_views integer,
  listing_views integer,
  call_taps integer,
  whatsapp_taps integer,
  enquiries integer,
  new_reviews integer,
  -- search_demand is keyed by the database's own date (UTC), so these follow
  -- the UTC day with the same date.
  searches integer,
  distinct_queries integer,
  zero_result_searches integer,

  -- From the live site, checked by the workflow just before it saves the row.
  sitemap_urls integer,
  sitemap_page_urls integer,
  sitemap_landing_urls integer,
  sitemap_tutor_urls integer,
  homepage_status smallint,
  homepage_ms integer,
  robots_lists_sitemap boolean,

  -- Google Search Console, empty until it is connected.
  gsc_clicks integer,
  gsc_impressions integer,
  gsc_avg_position numeric(6, 2),

  note text not null default ''
);

alter table public.seo_progress enable row level security;
revoke all on public.seo_progress from anon, authenticated, service_role;
grant select on public.seo_progress to authenticated;

create policy "admins read seo progress" on public.seo_progress
  for select to authenticated using ((select public.is_admin()));

-- Writes yesterday's row (Colombo time), and also fills any missing days of
-- the last 14 so the log has a row for every day even if a run was skipped.
-- Running it again the same day refreshes yesterday's row.
-- p_site holds the live-site numbers from the workflow, as JSON:
--   {"sitemap_urls": 120, "homepage_status": 200, "robots_lists_sitemap": true, ...}
-- Missing keys are saved as null. p_today is only for tests.
create function public.record_seo_progress(
  p_site jsonb default '{}'::jsonb,
  p_today date default (now() at time zone 'Asia/Colombo')::date
)
returns setof date
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yesterday date := p_today - 1;
  v_first date;
  v_day date;
  v_from timestamptz;
  v_to timestamptz;
  v_latest boolean;
begin
  select greatest(coalesce(max(day) + 1, v_yesterday), v_yesterday - 13)
  into v_first
  from public.seo_progress
  where day < v_yesterday;

  v_day := least(v_first, v_yesterday);
  while v_day <= v_yesterday loop
    v_from := v_day::timestamp at time zone 'Asia/Colombo';
    v_to := (v_day + 1)::timestamp at time zone 'Asia/Colombo';
    v_latest := v_day = v_yesterday;

    insert into public.seo_progress as p (
      day, recorded_at,
      live_tutors, avg_completeness, live_with_photo, live_with_faqs,
      subjects_with_tutors, towns_with_tutors, districts_with_tutors, approved_reviews_total,
      new_live_tutors, profile_views, listing_views, call_taps, whatsapp_taps,
      enquiries, new_reviews, searches, distinct_queries, zero_result_searches,
      sitemap_urls, sitemap_page_urls, sitemap_landing_urls, sitemap_tutor_urls,
      homepage_status, homepage_ms, robots_lists_sitemap,
      gsc_clicks, gsc_impressions, gsc_avg_position,
      note
    )
    select
      v_day, now(),
      case when v_latest then snap.live_tutors end,
      case when v_latest then snap.avg_completeness end,
      case when v_latest then snap.live_with_photo end,
      case when v_latest then snap.live_with_faqs end,
      case when v_latest then snap.subjects_with_tutors end,
      case when v_latest then snap.towns_with_tutors end,
      case when v_latest then snap.districts_with_tutors end,
      case when v_latest then snap.approved_reviews_total end,
      act.new_live_tutors, act.profile_views, act.listing_views, act.call_taps, act.whatsapp_taps,
      act.enquiries, act.new_reviews, act.searches, act.distinct_queries, act.zero_result_searches,
      case when v_latest then (p_site ->> 'sitemap_urls')::integer end,
      case when v_latest then (p_site ->> 'sitemap_page_urls')::integer end,
      case when v_latest then (p_site ->> 'sitemap_landing_urls')::integer end,
      case when v_latest then (p_site ->> 'sitemap_tutor_urls')::integer end,
      case when v_latest then (p_site ->> 'homepage_status')::smallint end,
      case when v_latest then (p_site ->> 'homepage_ms')::integer end,
      case when v_latest then (p_site ->> 'robots_lists_sitemap')::boolean end,
      case when v_latest then (p_site ->> 'gsc_clicks')::integer end,
      case when v_latest then (p_site ->> 'gsc_impressions')::integer end,
      case when v_latest then (p_site ->> 'gsc_avg_position')::numeric end,
      case when v_latest then '' else 'Filled in late: only the day''s activity is known.' end
    from (
      select
        count(*)::integer as live_tutors,
        round(avg(t.completeness), 1) as avg_completeness,
        (count(*) filter (where t.photo_path is not null))::integer as live_with_photo,
        (count(*) filter (where jsonb_array_length(t.faqs) > 0))::integer as live_with_faqs,
        (select count(distinct s.subject_id)::integer
           from public.tutor_subjects s
           join public.tutors st on st.id = s.tutor_id and st.status = 'live') as subjects_with_tutors,
        (select count(distinct l.town_id)::integer
           from public.tutor_locations l
           join public.tutors lt on lt.id = l.tutor_id and lt.status = 'live') as towns_with_tutors,
        (select count(distinct tw.district_id)::integer
           from public.tutor_locations l
           join public.tutors lt on lt.id = l.tutor_id and lt.status = 'live'
           join public.towns tw on tw.id = l.town_id) as districts_with_tutors,
        (select count(*)::integer from public.reviews r where r.status = 'approved') as approved_reviews_total
      from public.tutors t
      where t.status = 'live'
    ) as snap,
    (
      select
        (select count(*)::integer from public.tutors t
           where t.published_at >= v_from and t.published_at < v_to) as new_live_tutors,
        (select count(*)::integer from public.events e
           where e.created_at >= v_from and e.created_at < v_to
             and e.type = 'view' and e.page = 'profile') as profile_views,
        (select count(*)::integer from public.events e
           where e.created_at >= v_from and e.created_at < v_to
             and e.type = 'view' and e.page = 'listing') as listing_views,
        (select count(*)::integer from public.events e
           where e.created_at >= v_from and e.created_at < v_to and e.type = 'call') as call_taps,
        (select count(*)::integer from public.events e
           where e.created_at >= v_from and e.created_at < v_to and e.type = 'whatsapp') as whatsapp_taps,
        (select count(*)::integer from public.enquiries q
           where q.created_at >= v_from and q.created_at < v_to) as enquiries,
        (select count(*)::integer from public.reviews r
           where r.created_at >= v_from and r.created_at < v_to) as new_reviews,
        (select coalesce(sum(d.searches), 0)::integer from public.search_demand d
           where d.day = v_day) as searches,
        (select count(*)::integer from public.search_demand d
           where d.day = v_day) as distinct_queries,
        (select coalesce(sum(d.searches), 0)::integer from public.search_demand d
           where d.day = v_day and d.result_count = 0) as zero_result_searches
    ) as act
    on conflict (day) do update set
      recorded_at = excluded.recorded_at,
      live_tutors = excluded.live_tutors,
      avg_completeness = excluded.avg_completeness,
      live_with_photo = excluded.live_with_photo,
      live_with_faqs = excluded.live_with_faqs,
      subjects_with_tutors = excluded.subjects_with_tutors,
      towns_with_tutors = excluded.towns_with_tutors,
      districts_with_tutors = excluded.districts_with_tutors,
      approved_reviews_total = excluded.approved_reviews_total,
      new_live_tutors = excluded.new_live_tutors,
      profile_views = excluded.profile_views,
      listing_views = excluded.listing_views,
      call_taps = excluded.call_taps,
      whatsapp_taps = excluded.whatsapp_taps,
      enquiries = excluded.enquiries,
      new_reviews = excluded.new_reviews,
      searches = excluded.searches,
      distinct_queries = excluded.distinct_queries,
      zero_result_searches = excluded.zero_result_searches,
      sitemap_urls = excluded.sitemap_urls,
      sitemap_page_urls = excluded.sitemap_page_urls,
      sitemap_landing_urls = excluded.sitemap_landing_urls,
      sitemap_tutor_urls = excluded.sitemap_tutor_urls,
      homepage_status = excluded.homepage_status,
      homepage_ms = excluded.homepage_ms,
      robots_lists_sitemap = excluded.robots_lists_sitemap,
      gsc_clicks = excluded.gsc_clicks,
      gsc_impressions = excluded.gsc_impressions,
      gsc_avg_position = excluded.gsc_avg_position,
      note = excluded.note;

    return next v_day;
    v_day := v_day + 1;
  end loop;
end;
$$;
revoke execute on function public.record_seo_progress(jsonb, date) from public, anon, authenticated, service_role;
