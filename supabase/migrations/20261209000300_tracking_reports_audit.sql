-- Contact tracking, abuse reports and the admin audit log (plan: Phase 4).
-- All three are written only by the server with the service-role key.

create table public.events (
  id bigint generated always as identity primary key,
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  type text not null check (type in ('view', 'call', 'whatsapp')),
  page text not null default 'profile' check (page in ('profile', 'listing')),
  created_at timestamptz not null default now()
);
create index events_tutor_created_idx on public.events (tutor_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  reason text not null check (reason in ('fake', 'wrong_details', 'inappropriate', 'spam', 'other')),
  details text not null default '' check (char_length(details) <= 2000),
  reporter_contact text not null default '' check (char_length(reporter_contact) <= 200),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create index reports_tutor_status_idx on public.reports (tutor_id, status);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

alter table public.events enable row level security;
alter table public.reports enable row level security;
alter table public.audit_log enable row level security;

create policy "admins read events" on public.events
  for select to authenticated using ((select public.is_admin()));
create policy "admins manage reports" on public.reports
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins read audit log" on public.audit_log
  for select to authenticated using ((select public.is_admin()));
create policy "admins write own audit entries" on public.audit_log
  for insert to authenticated
  with check ((select public.is_admin()) and actor_id = (select auth.uid()));

-- The admin area edits taxonomy as the signed-in admin.
create policy "admins insert districts" on public.districts for insert to authenticated with check ((select public.is_admin()));
create policy "admins update districts" on public.districts for update to authenticated using ((select public.is_admin()));
create policy "admins insert towns" on public.towns for insert to authenticated with check ((select public.is_admin()));
create policy "admins update towns" on public.towns for update to authenticated using ((select public.is_admin()));
create policy "admins insert subjects" on public.subjects for insert to authenticated with check ((select public.is_admin()));
create policy "admins update subjects" on public.subjects for update to authenticated using ((select public.is_admin()));
create policy "admins insert levels" on public.levels for insert to authenticated with check ((select public.is_admin()));
create policy "admins update levels" on public.levels for update to authenticated using ((select public.is_admin()));

-- Three open reports hide a live profile until an admin reviews it.
create function public.auto_hide_reported_tutor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.reports where tutor_id = new.tutor_id and status = 'open') >= 3 then
    update public.tutors
    set status = 'suspended', reject_reason = 'Hidden automatically after 3 reports. An admin will review it.'
    where id = new.tutor_id and status = 'live';
    if found then
      insert into public.audit_log (actor_id, action, target_type, target_id, note)
      values (null, 'auto_hide', 'tutor', new.tutor_id::text, '3 open reports');
    end if;
  end if;
  return new;
end;
$$;

create trigger reports_auto_hide
  after insert on public.reports
  for each row execute function public.auto_hide_reported_tutor();

-- Views and contact taps for the dashboard. The owner or an admin only.
create function public.tutor_stats(p_tutor_id uuid, p_days integer default 30)
returns table (views bigint, calls bigint, whatsapps bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*) filter (where type = 'view'),
    count(*) filter (where type = 'call'),
    count(*) filter (where type = 'whatsapp')
  from public.events
  where tutor_id = p_tutor_id
    and created_at >= now() - make_interval(days => p_days)
    and (public.owns_tutor(p_tutor_id) or public.is_admin());
$$;

-- Keeps the events table small: run monthly (or from pg_cron) to drop raw
-- rows older than a year.
create function public.prune_old_events()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.events where created_at < now() - interval '400 days';
$$;
revoke execute on function public.prune_old_events() from public, anon, authenticated;
