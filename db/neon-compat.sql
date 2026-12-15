-- The small part of Supabase that the migrations in db/migrations were written
-- against, rebuilt for Neon (and plain Postgres in CI). scripts/db-migrate.mjs
-- runs this before every migration run. It is safe to run again.
--
-- How it fits together:
-- - The app connects as the database owner and, for each query, switches to
--   the role `anon` (visitors) or `authenticated` (signed-in users) with
--   SET LOCAL ROLE, and stores the user's id in request.jwt.claim.sub. So
--   auth.uid() and every RLS policy work exactly as they did on Supabase.
-- - Server-only work (tracking, admin email lookups, account deletion) runs as
--   the owner, which owns every table and so is not limited by RLS.
-- - auth.users mirrors the Neon Auth users: one row per person, created on
--   their first sign-in (lib/auth.ts). external_id is the Neon Auth user id;
--   id is the uuid every other table points at.
-- - Files live in Neon Object Storage, not in the database. The storage schema
--   below only exists so 20261209000400_storage.sql still runs; nothing uses it.

do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$;

-- Lets the owner (the role in DATABASE_URL) switch into these roles per query.
do $$
begin
  execute format('grant anon, authenticated, service_role to %I', current_user);
exception when others then
  raise notice 'Could not grant roles to %: %', current_user, sqlerrm;
end $$;

create schema if not exists auth;
create schema if not exists storage;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  external_id text unique,
  email text,
  raw_user_meta_data jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create or replace function auth.uid() returns uuid
language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create or replace function auth.role() returns text
language sql stable
as $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;

create table if not exists storage.buckets (
  id text primary key,
  name text,
  public boolean,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table if not exists storage.objects (
  id uuid default gen_random_uuid(),
  bucket_id text,
  name text
);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[]
language sql immutable
as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;

-- The same default grants Supabase gives these roles for new objects. RLS
-- policies, plus the column grants and revokes inside the migrations, then
-- decide what each can do. (No "grant ... on all tables" here: this file runs
-- again before later migrations and must not undo their revokes.)
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
