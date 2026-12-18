-- Verified tutor badge (plan: Phase 2 and later). A tutor uploads a
-- qualification document to the private verification-docs bucket and asks for
-- review; an admin checks it and sets tutors.verified_at, which shows a badge.

alter table public.tutors add column verified_at timestamptz;

-- Same trigger as 20261209000200, plus verified_at as a protected column.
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


create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (id) on delete cascade,
  doc_path text not null check (doc_path ~ '^tutors/[0-9a-f-]{36}/[a-z0-9-]+\.(pdf|jpg|png|webp)$'),
  doc_kind text not null
    check (doc_kind in ('degree', 'teaching_certificate', 'school_letter', 'other')),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text not null default '' check (char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index verification_requests_tutor_idx on public.verification_requests (tutor_id, created_at desc);
-- One open request per tutor at a time.
create unique index verification_requests_one_pending_idx
  on public.verification_requests (tutor_id) where status = 'pending';

alter table public.verification_requests enable row level security;

create policy "owner reads verification requests" on public.verification_requests
  for select to authenticated
  using (public.owns_tutor(tutor_id) or (select public.is_admin()));
create policy "owner asks for verification" on public.verification_requests
  for insert to authenticated
  with check (
    public.owns_tutor(tutor_id)
    and status = 'pending'
    and admin_note = ''
    and decided_at is null
    and doc_path like 'tutors/' || tutor_id::text || '/%'
  );
create policy "admins decide verification" on public.verification_requests
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "admins delete verification requests" on public.verification_requests
  for delete to authenticated
  using ((select public.is_admin()));

-- Private bucket: only the owner (upload, read, delete) and admins (read) see files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-docs',
  'verification-docs',
  false,
  4194304,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "owner uploads verification doc" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = 'tutors'
    and public.owns_tutor(((storage.foldername(name))[2])::uuid)
  );

create policy "owner or admin reads verification doc" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'verification-docs'
    and (
      (select public.is_admin())
      or (
        (storage.foldername(name))[1] = 'tutors'
        and public.owns_tutor(((storage.foldername(name))[2])::uuid)
      )
    )
  );

create policy "owner deletes verification doc" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = 'tutors'
    and public.owns_tutor(((storage.foldername(name))[2])::uuid)
  );
