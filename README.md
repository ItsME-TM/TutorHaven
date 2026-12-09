# TutorHaven

SEO-first directory and interactive map of Sri Lankan tutors. Next.js 16 (App Router) + Supabase (Postgres, Auth, Storage), deployed on Vercel. The full product plan is in [docs/PLAN.md](docs/PLAN.md); rules for contributors (and Claude Code) are in [CLAUDE.md](CLAUDE.md).

Without Supabase settings the site runs in **demo mode** with fake sample tutors, so it always builds. Add the Supabase settings below to switch on real profiles, sign-in, the tutor dashboard and the admin area.

## What is in the app

| Area             | Paths                                                                                                                                     | Notes                                                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public SEO pages | `/`, `/tutor/[slug]`, `/[subject]-tuition/[town]/[level]`, `/tuition-in/[town]`, `/district/[district]`, `/online/...`, `/map`, `/search` | Cached Server Components, revalidated with cache tags when tutors or admins save                                                                                     |
| Sign-in          | `/login`, `/auth/callback`                                                                                                                | Google and email magic link (`@supabase/ssr`)                                                                                                                        |
| Tutor dashboard  | `/dashboard`, `/dashboard/profile/{basics,subjects,classes,photo}`, `/dashboard/delete`                                                   | 4-step profile wizard, photo upload (resized to WebP in the browser), completeness score with tips, send for review, 30-day stats, share kit with QR, delete account |
| Admin            | `/admin`, `/admin/tutors`, `/admin/reports`, `/admin/taxonomy`, `/admin/audit`                                                            | Review queue, approve / reject with reason / suspend / restore, recheck list for edited live profiles, reports, add subjects and towns, audit log                    |
| Tracking         | `/api/track`                                                                                                                              | Profile views (1x1 image) and Call / WhatsApp taps (`<a ping>`), no client JavaScript                                                                                |
| Reports          | `/tutor/[slug]/report`                                                                                                                    | "Report this profile" form; 3 open reports hide a profile automatically                                                                                              |

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the brand values; Supabase is optional
npm run dev
```

Checks: `npm run lint && npm run typecheck && npm test && npm run test:e2e`.

## Supabase setup

### 1. Create the project

Create a project at [supabase.com](https://supabase.com) in the **Mumbai (ap-south-1)** or **Singapore** region (closest to Sri Lanka).

### 2. Create the database

Pick one way.

**A. Supabase CLI (recommended)**

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npm run db:push            # = supabase db push --include-seed
```

**B. SQL editor in the dashboard**

Open SQL Editor and run these files in order, each as its own query:

1. `supabase/migrations/20261209000100_taxonomy.sql`
2. `supabase/migrations/20261209000200_profiles_and_tutors.sql`
3. `supabase/migrations/20261209000300_tracking_reports_audit.sql`
4. `supabase/migrations/20261209000400_storage.sql`
5. `supabase/seed.sql` (25 districts, 57 towns, 30 subjects, 8 levels)

Optional: run `supabase/tests/rls_checks.sql` to prove the security rules. It runs in a transaction that is rolled back, and ends with `All RLS checks passed`.

What the migrations create:

- Tables: `districts`, `towns`, `subjects`, `levels`, `profiles`, `tutors`, `tutor_subjects`, `tutor_locations`, `events`, `reports`, `audit_log`, plus the `public_tutor_locations` view.
- Row Level Security on every table. Visitors only see live tutors; private addresses never leave the database unless the tutor ticks "show exact location".
- Triggers: a profile row for every sign-up; tutors cannot make themselves live or change protected columns; completeness score and `updated_at` are kept up to date; edits to a live profile's name, photo or bio flag it for recheck; 3 open reports hide a profile.
- Storage bucket `tutor-photos` (public read, 512 KB limit, owners write only their own folder).

When you change a seed CSV in `supabase/seed/`, run `npm run db:seed-sql` to rebuild `supabase/seed.sql`.

### 3. Auth settings

In **Authentication > URL Configuration**:

- **Site URL**: your production URL, e.g. `https://tutorhaven.lk` (or your `*.vercel.app` URL for now).
- **Redirect URLs**: add
  - `https://<your-domain>/auth/callback`
  - `https://*-<your-vercel-team>.vercel.app/**` (preview deployments)
  - `http://localhost:3000/**` (local development)

In **Authentication > Providers**:

- **Email** is on by default (magic link). The link must be opened in the same browser that asked for it.
- **Google**: create an OAuth client in Google Cloud Console (APIs & Services > Credentials > OAuth client ID, type "Web application"), add the callback URL that Supabase shows on the Google provider page as an authorised redirect URI, then paste the client ID and secret into Supabase.

The free Supabase email service sends only a few emails an hour. Before launch, add your own SMTP (Authentication > Emails > SMTP settings), for example Resend.

### 4. Make yourself an admin

Sign in once on the site, then run in the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

The dashboard then shows an "Admin area" button.

## Environment variables

Set these in `.env.local` locally and in **Vercel > Project > Settings > Environment Variables** (Production and Preview).

| Variable                        | Required                                   | Where to find it                                                                                                            |
| ------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_NAME`         | Yes                                        | Brand name, e.g. `TutorHaven`                                                                                               |
| `NEXT_PUBLIC_SITE_URL`          | Yes                                        | Production URL, e.g. `https://tutorhaven.lk`                                                                                |
| `NEXT_PUBLIC_SITE_TAGLINE`      | Yes                                        | e.g. `Find trusted tutors near you`                                                                                         |
| `NEXT_PUBLIC_CONTACT_EMAIL`     | Yes                                        | Public contact email                                                                                                        |
| `NEXT_PUBLIC_DEFAULT_LOCALE`    | Yes                                        | `en-LK`                                                                                                                     |
| `NEXT_PUBLIC_SUPABASE_URL`      | For real data                              | Supabase > Project Settings > API > Project URL                                                                             |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For real data                              | Same page, `anon` / publishable key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` also works)                                     |
| `SUPABASE_SERVICE_ROLE_KEY`     | For tracking, reports and account deletion | Same page, `service_role` / secret key. Server only; never prefix it with `NEXT_PUBLIC_` (`SUPABASE_SECRET_KEY` also works) |
| `RESEND_API_KEY`, `EMAIL_FROM`  | Optional                                   | Sends "profile approved / needs changes" emails                                                                             |

`NEXT_PUBLIC_*` values are baked in at build time, so redeploy after changing them.

## Deploying on Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, default build settings).
2. Add the environment variables above.
3. Optional: Settings > Functions > Function Region: `bom1` (Mumbai) or `sin1` (Singapore), the same region as Supabase.
4. Deploy. The build reads live tutors from Supabase; with an empty database it still builds and every tutor page simply 404s until the first tutor is approved.

## Testing the full flow after deploy

1. `/join` > **Create your free profile** > sign in with Google or email.
2. Fill the 4 steps, upload a photo, then **Send for review** on the dashboard.
3. Make your account an admin (SQL above), open `/admin`, and approve the profile.
4. The profile appears at `/tutor/<your-link>`, on its subject and town pages, on the map and in the sitemap. Tapping Call or WhatsApp there shows up in the dashboard stats.
5. Use **Report this profile** three times to see it hidden automatically, then restore it from `/admin`.
