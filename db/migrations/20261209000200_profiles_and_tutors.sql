-- Accounts and tutor profiles (plan: Phase 1).

-- ---------- profiles: one row per auth user ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'tutor' check (role in ('tutor', 'admin')),
  full_name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Admin check used inside policies. security definer so it can read profiles
-- without recursing into the profiles policies.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create policy "read own profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- New sign-ups get a profile with role 'tutor'. Admins are promoted by hand:
--   update public.profiles set role = 'admin' where email = 'you@example.com';
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- tutors ----------

create table public.tutors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 80),
  display_name text not null check (char_length(display_name) between 2 and 80),
  headline text not null default '' check (char_length(headline) <= 120),
  bio text not null default '' check (char_length(bio) <= 3000),
  photo_path text,
  years_experience smallint check (years_experience between 0 and 70),
  qualifications text not null default '' check (char_length(qualifications) <= 1000),
  mediums text[] not null default '{}' check (mediums <@ array['si', 'ta', 'en']),
  class_types text[] not null default '{}'
    check (class_types <@ array['individual', 'group', 'mass', 'online', 'home_visit']),
  fee_min_lkr integer check (fee_min_lkr >= 0),
  fee_max_lkr integer check (fee_max_lkr >= 0),
  timetable text not null default '' check (char_length(timetable) <= 1000),
  phone_public text not null default '',
  whatsapp text,
  facebook_url text,
  youtube_url text,
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'live', 'rejected', 'suspended')),
  reject_reason text,
  -- Edits to name, photo or bio of a live profile put it on the admin recheck list.
  needs_recheck boolean not null default false,
  plan_code text not null default 'free' check (plan_code in ('free', 'basic', 'pro')),
  completeness smallint not null default 0 check (completeness between 0 and 100),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fee_max_lkr is null or fee_min_lkr is null or fee_max_lkr >= fee_min_lkr)
);

create index tutors_status_published_idx on public.tutors (status, published_at desc);

create table public.tutor_subjects (
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  subject_id smallint not null references public.subjects (id),
  level_id smallint not null references public.levels (id),
  primary key (tutor_id, subject_id, level_id)
);
create index tutor_subjects_subject_level_idx on public.tutor_subjects (subject_id, level_id);

create table public.tutor_locations (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  town_id smallint not null references public.towns (id),
  venue_name text check (char_length(venue_name) <= 120),
  -- Private unless show_exact_location is true (see CLAUDE.md).
  address_line text check (char_length(address_line) <= 200),
  is_home_visit boolean not null default false,
  venue_lat double precision check (venue_lat between 5.5 and 10.1),
  venue_lng double precision check (venue_lng between 79.3 and 82.1),
  show_exact_location boolean not null default false,
  sort smallint not null default 0
);
create index tutor_locations_tutor_idx on public.tutor_locations (tutor_id);
create index tutor_locations_town_idx on public.tutor_locations (town_id);

-- ---------- completeness (same weights as lib/completeness.ts) ----------

create function public.tutor_completeness(t public.tutors)
returns smallint
language sql
stable
set search_path = ''
as $$
  select (
      case when char_length(t.display_name) >= 2 and char_length(t.headline) >= 10 then 10 else 0 end
    + case when char_length(t.bio) >= 300 then 20 when char_length(t.bio) >= 100 then 10 else 0 end
    + case when t.photo_path is not null then 15 else 0 end
    + case when exists (select 1 from public.tutor_subjects s where s.tutor_id = t.id) then 15 else 0 end
    + case when exists (select 1 from public.tutor_locations l where l.tutor_id = t.id)
             or 'online' = any (t.class_types) then 15 else 0 end
    + case when t.phone_public <> '' then 10 else 0 end
    + case when cardinality(t.mediums) > 0 then 5 else 0 end
    + case when char_length(t.qualifications) >= 10 then 5 else 0 end
    + case when t.fee_min_lkr is not null or char_length(t.timetable) >= 10 then 5 else 0 end
  )::smallint;
$$;

-- ---------- protected columns + bookkeeping ----------

-- True for the service role and for SQL run in the dashboard / CLI.
create function public.is_trusted_caller()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user not in ('anon', 'authenticated') or (select auth.role()) = 'service_role';
$$;

create function public.tutors_before_write()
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
        or new.bio is distinct from old.bio) then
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

create trigger tutors_before_write
  before insert or update on public.tutors
  for each row execute function public.tutors_before_write();

-- Changing subjects or locations touches the parent so completeness and
-- updated_at stay correct.
create function public.touch_parent_tutor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.tutors set updated_at = now()
  where id = coalesce(new.tutor_id, old.tutor_id);
  return null;
end;
$$;

create trigger tutor_subjects_touch after insert or update or delete on public.tutor_subjects
  for each row execute function public.touch_parent_tutor();
create trigger tutor_locations_touch after insert or update or delete on public.tutor_locations
  for each row execute function public.touch_parent_tutor();

-- ---------- RLS ----------

alter table public.tutors enable row level security;
alter table public.tutor_subjects enable row level security;
alter table public.tutor_locations enable row level security;

create function public.owns_tutor(p_tutor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tutors where id = p_tutor_id and user_id = (select auth.uid())
  );
$$;

create function public.tutor_is_live(p_tutor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.tutors where id = p_tutor_id and status = 'live');
$$;

create policy "live tutors are public" on public.tutors
  for select to anon, authenticated
  using (status = 'live');
create policy "owner reads own tutor" on public.tutors
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "owner creates own tutor" on public.tutors
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "owner updates own tutor" on public.tutors
  for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "owner deletes own tutor" on public.tutors
  for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "subjects of live tutors are public" on public.tutor_subjects
  for select to anon, authenticated
  using (public.tutor_is_live(tutor_id) or public.owns_tutor(tutor_id) or (select public.is_admin()));
create policy "owner manages subjects" on public.tutor_subjects
  for all to authenticated
  using (public.owns_tutor(tutor_id) or (select public.is_admin()))
  with check (public.owns_tutor(tutor_id) or (select public.is_admin()));

-- address_line is in this table, so anon reads go through the
-- public_tutor_locations view below, which hides it unless the tutor opted in.
create policy "owner reads locations" on public.tutor_locations
  for select to authenticated
  using (public.owns_tutor(tutor_id) or (select public.is_admin()));
create policy "owner manages locations" on public.tutor_locations
  for all to authenticated
  using (public.owns_tutor(tutor_id) or (select public.is_admin()))
  with check (public.owns_tutor(tutor_id) or (select public.is_admin()));

-- Public view of class locations for live tutors. Private fields are nulled
-- here so they never leave the database for anonymous visitors.
create view public.public_tutor_locations
with (security_invoker = false)
as
select
  l.id,
  l.tutor_id,
  l.town_id,
  l.venue_name,
  case when l.show_exact_location then l.address_line end as address_line,
  l.is_home_visit,
  case when l.show_exact_location then l.venue_lat end as venue_lat,
  case when l.show_exact_location then l.venue_lng end as venue_lng,
  l.show_exact_location,
  l.sort
from public.tutor_locations l
join public.tutors t on t.id = l.tutor_id
where t.status = 'live';

revoke all on public.public_tutor_locations from anon, authenticated;
grant select on public.public_tutor_locations to anon, authenticated;
