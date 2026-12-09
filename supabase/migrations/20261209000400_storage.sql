-- Tutor photos (plan: Auth, RLS and storage).
-- Path: tutors/{tutor_id}/avatar-{timestamp}.webp. Public read; only the owner
-- can write inside their own tutor folder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tutor-photos', 'tutor-photos', true, 524288, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "owner uploads tutor photo" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'tutor-photos'
    and (storage.foldername(name))[1] = 'tutors'
    and public.owns_tutor(((storage.foldername(name))[2])::uuid)
  );

create policy "owner updates tutor photo" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'tutor-photos'
    and (storage.foldername(name))[1] = 'tutors'
    and public.owns_tutor(((storage.foldername(name))[2])::uuid)
  );

create policy "owner deletes tutor photo" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'tutor-photos'
    and (storage.foldername(name))[1] = 'tutors'
    and public.owns_tutor(((storage.foldername(name))[2])::uuid)
  );
