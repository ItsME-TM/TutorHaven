-- Enquiry form (plan: Phase 2 and later). Parents send a message from a live
-- tutor's profile; the tutor reads it in the dashboard inbox. Rows are inserted
-- only by the server (service role) after validation, captcha and rate limit.

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  parent_name text not null check (char_length(parent_name) between 2 and 80),
  contact_phone text not null default '' check (char_length(contact_phone) <= 20),
  contact_email text not null default '' check (char_length(contact_email) <= 200),
  student_level text not null default '' check (char_length(student_level) <= 80),
  message text not null check (char_length(message) between 10 and 1500),
  status text not null default 'new' check (status in ('new', 'replied', 'archived')),
  -- Salted daily hash of the sender's IP, only for rate limiting. Never the raw IP.
  ip_hash text not null default '' check (char_length(ip_hash) <= 64),
  created_at timestamptz not null default now(),
  check (contact_phone <> '' or contact_email <> '')
);
create index enquiries_tutor_created_idx on public.enquiries (tutor_id, created_at desc);
create index enquiries_ip_created_idx on public.enquiries (ip_hash, created_at desc);

alter table public.enquiries enable row level security;

create policy "owner reads enquiries" on public.enquiries
  for select to authenticated
  using (public.owns_tutor(tutor_id) or (select public.is_admin()));
create policy "owner updates enquiry status" on public.enquiries
  for update to authenticated
  using (public.owns_tutor(tutor_id) or (select public.is_admin()))
  with check (public.owns_tutor(tutor_id) or (select public.is_admin()));
create policy "owner deletes enquiries" on public.enquiries
  for delete to authenticated
  using (public.owns_tutor(tutor_id) or (select public.is_admin()));

-- Tutors may only change the status column, never the message they received.
revoke insert, update on public.enquiries from anon, authenticated;
grant update (status) on public.enquiries to authenticated;

-- Dashboard stats gain an enquiries count. Same owner/admin rule as before.
drop function public.tutor_stats(uuid, integer);
create function public.tutor_stats(p_tutor_id uuid, p_days integer default 30)
returns table (views bigint, calls bigint, whatsapps bigint, enquiries bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*) filter (where e.type = 'view'),
    count(*) filter (where e.type = 'call'),
    count(*) filter (where e.type = 'whatsapp'),
    (
      select count(*) from public.enquiries q
      where q.tutor_id = p_tutor_id
        and q.created_at >= now() - make_interval(days => p_days)
        and (public.owns_tutor(p_tutor_id) or public.is_admin())
    )
  from public.events e
  where e.tutor_id = p_tutor_id
    and e.created_at >= now() - make_interval(days => p_days)
    and (public.owns_tutor(p_tutor_id) or public.is_admin());
$$;
