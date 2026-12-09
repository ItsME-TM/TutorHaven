# TutorHaven

SEO-first directory and interactive map of Sri Lankan tutors. Next.js 16 (App Router) + Supabase (Postgres, Auth, Storage), deployed on Vercel. The full product plan is in [docs/PLAN.md](docs/PLAN.md); rules for contributors (and Claude Code) are in [CLAUDE.md](CLAUDE.md).

Without Supabase settings the site runs in **demo mode** with fake sample tutors, so it always builds. Add the Supabase settings below to switch on real profiles, sign-in, the tutor dashboard and the admin area.

## What is in the app

| Area                        | Paths                                                                                                                                                       | Notes                                                                                                                                                                   |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public SEO pages            | `/`, `/tutor/[slug]`, `/[subject]-tuition/[town]/[level]`, `/tuition-in/[town]`, `/district/[district]`, `/online/...`, `/map`, `/search`                   | Cached Server Components, revalidated with cache tags when tutors or admins save                                                                                        |
| Sign-in                     | `/login`, `/auth/callback`                                                                                                                                  | Google and email magic link (`@supabase/ssr`)                                                                                                                           |
| Tutor dashboard             | `/dashboard`, `/dashboard/profile/{basics,subjects,classes,photo}`, `/dashboard/delete`                                                                     | 4-step profile wizard, photo upload (resized to WebP in the browser), completeness score with tips, send for review, 30-day stats, share kit with QR, delete account    |
| Admin                       | `/admin`, `/admin/tutors`, `/admin/reports`, `/admin/taxonomy`, `/admin/audit`                                                                              | Review queue, approve / reject with reason / suspend / restore, recheck list for edited live profiles, reports, add subjects and towns, audit log                       |
| Tracking                    | `/api/track`                                                                                                                                                | Profile views (1x1 image) and Call / WhatsApp taps (`<a ping>`), no client JavaScript                                                                                   |
| Reports                     | `/tutor/[slug]/report`                                                                                                                                      | "Report this profile" form; 3 open reports hide a profile automatically                                                                                                 |
| Messages                    | `/tutor/[slug]/message`, `/dashboard/enquiries`                                                                                                             | Parents send a message from a profile; the tutor gets an email (with Resend) and an inbox with WhatsApp / call / email reply buttons and new, replied, archived folders |
| Reviews                     | `/tutor/[slug]/review`, `/admin/reviews`                                                                                                                    | 1 to 5 star reviews, shown only after an admin approves them; average rating on profiles and cards, plus `AggregateRating` JSON-LD                                      |
| Verified badge              | `/dashboard/verification`, `/admin/verification`                                                                                                            | Tutors upload a certificate to a private bucket; an admin opens it with a 10-minute signed link and approves, which shows a "Verified" badge                            |
| SEO landing pages (round 3) | `/exams`, `/exams/[level]`, `/exams/[level]/[town]`, `/medium/[medium]`, `/medium/[medium]/[subject]-tuition`, `/tuition-fees`, `/guides`, `/guides/[slug]` | Exam and teaching-medium pages, typical fees from tutors' own listings, study guides with `Article` JSON-LD; short town pages also list tutors from nearby towns        |
| Tutor FAQ                   | `/dashboard/profile/faqs`                                                                                                                                   | Tutors answer up to 6 parent questions; shown on the profile and in `FAQPage` JSON-LD; edits to a live profile flag it for recheck                                      |
| Search demand               | `/admin/search-demand`                                                                                                                                      | What visitors searched in the last 30 days and how many tutors matched, to show which towns and subjects need tutors (query text only, no IP or user)                   |
| Crawling                    | `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/manifest.webmanifest`, `/indexnow-key.txt`                                                                    | Sitemap index with pages, landing and tutor sitemaps (tutor photos included); filtered listing URLs send `X-Robots-Tag: noindex`; optional IndexNow pings               |
| Spam protection             | report, message and review forms                                                                                                                            | Honeypot, hourly limit per visitor (salted daily IP hash, never the raw IP), links and rude words refused, optional Cloudflare Turnstile                                |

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
5. `supabase/migrations/20261210000100_enquiries.sql`
6. `supabase/migrations/20261210000200_reviews.sql`
7. `supabase/migrations/20261210000300_verification.sql`
8. `supabase/migrations/20261210000400_report_rate_limit.sql`
9. `supabase/migrations/20261211000100_faqs_and_search_demand.sql`
10. `supabase/seed.sql` (25 districts, 57 towns, 30 subjects, 8 levels)

**Already ran earlier migrations?** With the CLI, `npm run db:push` applies only the new files. In the SQL editor, run only the files you have not run yet, in order (round two added files 5 to 8, round three added file 9); do not run the seed again.

Optional: run `supabase/tests/rls_checks.sql` to prove the security rules. It runs in a transaction that is rolled back, and ends with `All RLS checks passed`.

What the migrations create:

- Tables: `districts`, `towns`, `subjects`, `levels`, `profiles`, `tutors`, `tutor_subjects`, `tutor_locations`, `events`, `reports`, `audit_log`, `enquiries`, `reviews`, `verification_requests`, plus the `public_tutor_locations` and `public_reviews` views.
- Row Level Security on every table. Visitors only see live tutors; private addresses never leave the database unless the tutor ticks "show exact location".
- Triggers: a profile row for every sign-up; tutors cannot make themselves live or change protected columns; completeness score and `updated_at` are kept up to date; edits to a live profile's name, photo or bio flag it for recheck; 3 open reports hide a profile.
- Storage bucket `tutor-photos` (public read, 512 KB limit, owners write only their own folder).
- Storage bucket `verification-docs` (private, 4 MB limit, PDF or image; only the owner and admins can read a file).
- Enquiries can only be read by the tutor they were sent to (who can change only their status); reviews are written by the server as `pending`, and visitors only see approved ones without the reviewer's contact; tutors cannot set `verified_at` themselves.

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

| Variable                                                 | Required                                   | Where to find it                                                                                                                              |
| -------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_NAME`                                  | Yes                                        | Brand name, e.g. `TutorHaven`                                                                                                                 |
| `NEXT_PUBLIC_SITE_URL`                                   | Yes                                        | Production URL, e.g. `https://tutorhaven.lk`                                                                                                  |
| `NEXT_PUBLIC_SITE_TAGLINE`                               | Yes                                        | e.g. `Find trusted tutors near you`                                                                                                           |
| `NEXT_PUBLIC_CONTACT_EMAIL`                              | Yes                                        | Public contact email                                                                                                                          |
| `NEXT_PUBLIC_DEFAULT_LOCALE`                             | Yes                                        | `en-LK`                                                                                                                                       |
| `NEXT_PUBLIC_SUPABASE_URL`                               | For real data                              | Supabase > Project Settings > API > Project URL                                                                                               |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                          | For real data                              | Same page, `anon` / publishable key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` also works)                                                       |
| `SUPABASE_SERVICE_ROLE_KEY`                              | For tracking, reports and account deletion | Same page, `service_role` / secret key. Server only; never prefix it with `NEXT_PUBLIC_` (`SUPABASE_SECRET_KEY` also works)                   |
| `RESEND_API_KEY`, `EMAIL_FROM`                           | Optional                                   | Sends "profile approved / needs changes", "new message from a parent" and "verified / not verified" emails                                    |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Optional                                   | Cloudflare Turnstile on the report, message and review forms. Both must be set; without them the forms use only the honeypot and hourly limit |
| `IP_HASH_SALT`                                           | Optional                                   | Any long random string. Salts the daily IP hash used for the hourly limit; falls back to the service-role key                                 |
| `INDEXNOW_KEY`                                           | Optional                                   | Any 8 to 128 letters, digits or dashes (e.g. a UUID). When set, Bing and Yandex are pinged whenever a tutor profile changes; see below        |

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
5. On the profile, use **Send a message**: it appears in `/dashboard/enquiries` (and in the tutor's email when Resend is set up).
6. Use **Write a review**, then approve it in `/admin/reviews`: the stars appear on the profile and cards.
7. In `/dashboard/verification`, upload a PDF or photo, then approve it in `/admin/verification`: the Verified badge appears.
8. Use **Report this profile** three times to see it hidden automatically, then restore it from `/admin`.

## After launch: search engines

1. **Google Search Console**: add the domain property, then under **Sitemaps** submit `https://<your-domain>/sitemap.xml`. It is a sitemap index that lists three child sitemaps (pages, landing pages, tutors), so you only submit one URL.
2. **Bing Webmaster Tools**: import the site from Search Console (one click), or add it and submit the same sitemap URL.
3. **IndexNow (optional)**: set `INDEXNOW_KEY` in Vercel and redeploy. Check `https://<your-domain>/indexnow-key.txt` shows the key. From then on every approval, suspension or edit of a live profile pings IndexNow, so Bing and Yandex recrawl the profile within minutes. Google does not use IndexNow; it reads the sitemap.
4. **Housekeeping (monthly, or with pg_cron)**: `select public.prune_old_events(); select public.prune_search_demand();` keeps the tracking and search tables small.
5. **Search demand**: check `/admin/search-demand` every week or two. Searches with no results are towns and subjects parents want but the site cannot serve yet: recruit tutors there first.

### Optional: Cloudflare Turnstile

1. In the Cloudflare dashboard, open **Turnstile > Add widget**, add your domain (and `localhost` for testing), mode **Managed**.
2. Copy the site key into `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret key into `TURNSTILE_SECRET_KEY` in Vercel, then redeploy.
3. The widget then shows on the report, message and review forms only (these pages are not indexed). Other public pages still load no extra JavaScript.
