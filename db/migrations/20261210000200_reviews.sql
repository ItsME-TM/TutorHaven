-- Student and parent reviews with moderation (plan: Phase 2 and later).
-- Reviews are inserted by the server (service role) as 'pending' and only an
-- admin can approve them. Visitors read approved reviews of live tutors through
-- the public_reviews view, which never exposes the reviewer's contact or IP hash.

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  reviewer_name text not null check (char_length(reviewer_name) between 2 and 60),
  reviewer_relation text not null check (reviewer_relation in ('student', 'parent')),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 20 and 1500),
  -- Private: lets an admin confirm the reviewer is a real student or parent.
  reviewer_contact text not null default '' check (char_length(reviewer_contact) <= 200),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  ip_hash text not null default '' check (char_length(ip_hash) <= 64),
  created_at timestamptz not null default now(),
  moderated_at timestamptz
);
create index reviews_tutor_status_idx on public.reviews (tutor_id, status, created_at desc);
create index reviews_status_created_idx on public.reviews (status, created_at);
create index reviews_ip_created_idx on public.reviews (ip_hash, created_at desc);

alter table public.reviews enable row level security;

create policy "admins manage reviews" on public.reviews
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke insert on public.reviews from anon, authenticated;

create view public.public_reviews
with (security_invoker = false)
as
select
  r.id,
  r.tutor_id,
  r.reviewer_name,
  r.reviewer_relation,
  r.rating,
  r.body,
  r.created_at
from public.reviews r
join public.tutors t on t.id = r.tutor_id
where r.status = 'approved' and t.status = 'live';

revoke all on public.public_reviews from anon, authenticated;
grant select on public.public_reviews to anon, authenticated;
