-- Round three (SEO): tutor-written FAQs and the search demand report.

-- ---------- Tutor-written FAQ ----------
-- Up to 6 { question, answer } pairs, shown on the profile and in FAQPage
-- JSON-LD. Stored as jsonb on tutors, so the existing RLS policies apply.

create function public.valid_tutor_faqs(p_faqs jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p_faqs) = 'array'
    and jsonb_array_length(p_faqs) <= 6
    and not exists (
      select 1
      from jsonb_array_elements(p_faqs) as item
      where not coalesce(
        jsonb_typeof(item) = 'object'
        and jsonb_typeof(item -> 'question') = 'string'
        and jsonb_typeof(item -> 'answer') = 'string'
        and char_length(item ->> 'question') between 1 and 150
        and char_length(item ->> 'answer') between 1 and 600,
        false)
    );
$$;

alter table public.tutors
  add column faqs jsonb not null default '[]'::jsonb
  constraint tutors_faqs_valid check (public.valid_tutor_faqs(faqs));

-- Same trigger as 20261210000300, plus: editing the FAQ of a live profile
-- flags it for an admin spot-check, like name, photo and bio edits.
create or replace function public.tutors_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_trusted_caller() and not public.is_admin() then
      new.status := 'draft';
      new.plan_code := 'free';
      new.published_at := null;
      new.reject_reason := null;
      new.needs_recheck := false;
      new.verified_at := null;
    end if;
    if new.status = 'live' and new.published_at is null then
      new.published_at := now();
    end if;
  else
    if not public.is_trusted_caller() and not public.is_admin() then
      -- Owners may only submit for review (draft/rejected -> pending) or withdraw (pending -> draft).
      if new.status is distinct from old.status
         and not (old.status in ('draft', 'rejected') and new.status = 'pending')
         and not (old.status = 'pending' and new.status = 'draft') then
        raise exception 'status can only be changed by an admin' using errcode = '42501';
      end if;
      if new.plan_code is distinct from old.plan_code
         or new.published_at is distinct from old.published_at
         or new.user_id is distinct from old.user_id
         or new.verified_at is distinct from old.verified_at
         or (new.reject_reason is distinct from old.reject_reason and new.status <> 'pending') then
        raise exception 'protected column' using errcode = '42501';
      end if;
      -- The public URL is fixed once a profile has been published.
      if new.slug is distinct from old.slug and old.published_at is not null then
        raise exception 'slug cannot change after the profile was published' using errcode = '42501';
      end if;
      if new.status = 'pending' then
        new.reject_reason := null;
      end if;
      if old.status = 'live' and (
           new.display_name is distinct from old.display_name
        or new.photo_path is distinct from old.photo_path
        or new.bio is distinct from old.bio
        or new.faqs is distinct from old.faqs) then
        new.needs_recheck := true;
      end if;
    end if;
    if new.status = 'live' and old.status <> 'live' and new.published_at is null then
      new.published_at := now();
    end if;
  end if;

  new.updated_at := now();
  new.completeness := public.tutor_completeness(new);
  return new;
end;
$$;


-- ---------- Search demand report ----------
-- What visitors search for on /search, one row per normalised query per day,
-- with the number of matching tutors. No IP, user or session is stored. The
-- server writes through record_search() with the service role; only admins
-- can read it.

create table public.search_demand (
  day date not null default current_date,
  query text not null check (char_length(query) between 1 and 100),
  searches integer not null default 1 check (searches > 0),
  result_count integer not null default 0 check (result_count >= 0),
  primary key (day, query)
);
create index search_demand_query_idx on public.search_demand (query);

alter table public.search_demand enable row level security;

create policy "admins read search demand" on public.search_demand
  for select to authenticated using ((select public.is_admin()));

create function public.record_search(p_query text, p_result_count integer)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.search_demand (query, result_count)
  values (left(lower(btrim(regexp_replace(p_query, '\s+', ' ', 'g'))), 100), greatest(p_result_count, 0))
  on conflict (day, query) do update
    set searches = public.search_demand.searches + 1,
        result_count = excluded.result_count;
$$;
revoke execute on function public.record_search(text, integer) from public, anon, authenticated;
grant execute on function public.record_search(text, integer) to service_role;

-- Last 30 days, grouped by query, for the admin report.
create view public.search_demand_30d
with (security_invoker = true)
as
select
  query,
  sum(searches)::integer as searches,
  (array_agg(result_count order by day desc))[1] as latest_result_count,
  max(day) as last_searched
from public.search_demand
where day >= current_date - 30
group by query;
grant select on public.search_demand_30d to authenticated;

-- Keeps the table small: run monthly (or from pg_cron).
create function public.prune_search_demand()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.search_demand where day < current_date - 180;
$$;
revoke execute on function public.prune_search_demand() from public, anon, authenticated;
