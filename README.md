# TutorHaven

SEO-first directory and interactive map of Sri Lankan tutors. Next.js 16 (App Router) + Neon (Postgres, Neon Auth, Object Storage), deployed on Vercel. The full product plan is in [docs/PLAN.md](docs/PLAN.md); rules for contributors (and Claude Code) are in [CLAUDE.md](CLAUDE.md).

Without `DATABASE_URL` the site runs in **demo mode** with fake sample tutors, so it always builds. Add the Neon settings below to switch on real profiles, sign-in, the tutor dashboard and the admin area.

## What is in the app

| Area                        | Paths                                                                                                                                                       | Notes                                                                                                                                                                                                            |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public SEO pages            | `/`, `/tutor/[slug]`, `/[subject]-tuition/[town]/[level]`, `/tuition-in/[town]`, `/district/[district]`, `/online/...`, `/map`, `/search`                   | Cached Server Components, revalidated with cache tags when tutors or admins save                                                                                                                                 |
| Sign-in                     | `/login`, `/auth/callback`                                                                                                                                  | Google and email magic link (Neon Auth, `@neon/auth`)                                                                                                                                                            |
| Tutor dashboard             | `/dashboard`, `/dashboard/setup`, `/dashboard/profile/{basics,subjects,classes,photo,faqs}`, `/dashboard/delete`                                            | one-page setup for new tutors, everything else under edit profile, photo upload (resized to WebP in the browser), completeness score with tips, send for review, 30-day stats, share kit with QR, delete account |
| Admin                       | `/admin`, `/admin/tutors`, `/admin/reports`, `/admin/taxonomy`, `/admin/audit`                                                                              | Review queue, approve / reject with reason / suspend / restore, recheck list for edited live profiles, reports, add subjects and towns, audit log                                                                |
| Tracking                    | `/api/track`                                                                                                                                                | Profile views (1x1 image) and Call / WhatsApp taps (`<a ping>`), no client JavaScript                                                                                                                            |
| Reports                     | `/tutor/[slug]/report`                                                                                                                                      | "Report this profile" form; 3 open reports hide a profile automatically                                                                                                                                          |
| Messages                    | `/tutor/[slug]/message`, `/dashboard/enquiries`                                                                                                             | Parents send a message from a profile; the tutor gets an email (with Resend) and an inbox with WhatsApp / call / email reply buttons and new, replied, archived folders                                          |
| Reviews                     | `/tutor/[slug]/review`, `/admin/reviews`                                                                                                                    | 1 to 5 star reviews, shown only after an admin approves them; average rating on profiles and cards, plus `AggregateRating` JSON-LD                                                                               |
| Verified badge              | `/dashboard/verification`, `/admin/verification`                                                                                                            | Tutors upload a certificate to a private bucket; an admin opens it with a 10-minute signed link and approves, which shows a "Verified" badge                                                                     |
| SEO landing pages (round 3) | `/exams`, `/exams/[level]`, `/exams/[level]/[town]`, `/medium/[medium]`, `/medium/[medium]/[subject]-tuition`, `/tuition-fees`, `/guides`, `/guides/[slug]` | Exam and teaching-medium pages, typical fees from tutors' own listings, study guides with `Article` JSON-LD; short town pages also list tutors from nearby towns                                                 |
| Tutor FAQ                   | `/dashboard/profile/faqs`                                                                                                                                   | Tutors answer up to 6 parent questions; shown on the profile and in `FAQPage` JSON-LD; edits to a live profile flag it for recheck                                                                               |
| Search demand               | `/admin/search-demand`                                                                                                                                      | What visitors searched in the last 30 days and how many tutors matched, to show which towns and subjects need tutors (query text only, no IP or user)                                                            |
| Crawling                    | `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/manifest.webmanifest`, `/indexnow-key.txt`                                                                    | Sitemap index with pages, landing and tutor sitemaps (tutor photos included); filtered listing URLs send `X-Robots-Tag: noindex`; optional IndexNow pings                                                        |
| Spam protection             | report, message and review forms                                                                                                                            | Honeypot, hourly limit per visitor (salted daily IP hash, never the raw IP), links and rude words refused, optional Cloudflare Turnstile                                                                         |

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the brand values; Neon is optional
npm run dev
```

Checks: `npm run lint && npm run typecheck && npm test && npm run test:e2e`.

## Neon setup

### 1. Create the project

Create a project at [neon.com](https://neon.com) in the **AWS Asia Pacific (Singapore)** region (closest to Sri Lanka).

### 2. Create the database

Copy the connection strings from **Connect** in the Neon Console into `.env.local`: the pooled one (host contains `-pooler`) as `DATABASE_URL`, and the direct one as `DATABASE_URL_UNPOOLED`. Then run:

```bash
npm run db:push     # setup + every new migration + taxonomy seed
```

`npm run db:push` (scripts/db-migrate.mjs) first runs `db/neon-compat.sql`, which adds the `anon`, `authenticated` and `service_role` roles, `auth.uid()` and the `auth.users` table that the migrations and their RLS rules expect. It then runs each file in `db/migrations` that has not run yet (recorded in `meta.schema_migrations`) and loads `db/seed.sql` (25 districts, 57 towns, 30 subjects, 8 levels). Running it again only applies new files. `npm run db:migrate` does the same without the seed.

Optional: run `db/tests/rls_checks.sql` (psql or the Neon SQL editor) to prove the security rules. It runs in a transaction that is rolled back, and ends with `All RLS checks passed`.

What the migrations create:

- Tables: `districts`, `towns`, `subjects`, `levels`, `profiles`, `tutors`, `tutor_subjects`, `tutor_locations`, `events`, `reports`, `audit_log`, `enquiries`, `reviews`, `verification_requests`, plus the `public_tutor_locations` and `public_reviews` views.
- Row Level Security on every table. Visitors only see live tutors; private addresses never leave the database unless the tutor ticks "show exact location".
- Triggers: a profile row for every sign-up; tutors cannot make themselves live or change protected columns; completeness score and `updated_at` are kept up to date; edits to a live profile's name, photo or bio flag it for recheck; 3 open reports hide a profile.
- Enquiries can only be read by the tutor they were sent to (who can change only their status); reviews are written by the server as `pending`, and visitors only see approved ones without the reviewer's contact; tutors cannot set `verified_at` themselves.

How the app uses it (lib/db): every query runs in a short transaction as `anon` (public pages), as `authenticated` with `auth.uid()` set to the signed-in tutor (dashboard and admin, so RLS applies), or as the database owner for server-only work after the caller is checked (tracking, public forms, account deletion).

When you change a seed CSV in `db/seed/`, run `npm run db:seed-sql` to rebuild `db/seed.sql`.

### 3. Sign-in (Neon Auth)

In the Neon Console, open **Auth** and turn it on for the project. Then:

- Copy the Auth URL into `NEON_AUTH_BASE_URL`.
- Set `NEON_AUTH_COOKIE_SECRET` to at least 32 random characters (`openssl rand -base64 32`). It signs the session cookie.
- Turn on the **magic link** sign-in method (email).
- Google: Neon's shared Google keys only work for testing. For production, create an OAuth client in Google Cloud Console (APIs & Services > Credentials > OAuth client ID, type "Web application"), add the redirect URI that Neon shows on its Google provider settings, and paste the client ID and secret into Neon.
- Add your domains to the trusted domains list: your production URL, `http://localhost:3000` and your Vercel preview URLs.

Sign-in runs through this site: `/api/auth/*` passes requests to Neon Auth, `proxy.ts` finishes the Google sign-in and guards `/dashboard` and `/admin`, and `/auth/callback` continues to the page the tutor asked for. The first time someone signs in, the app adds their row to `auth.users`, which creates their profile.

### 4. Photo and document storage (Neon Object Storage)

In the Neon Console, open **Storage** for the project's main branch and:

- Create a bucket `tutor-photos` with access level **public_read** (photos load straight from Neon).
- Create a bucket `verification-docs` and keep it **private**. Admins open documents with 10-minute signed links.
- Create an access key and set `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3` (the branch's storage endpoint) and `AWS_REGION`.

Uploads go through Server Actions, which check the tutor, the file type and size (photos up to 512 KB after the browser resizes them, documents up to 4 MB) and always write inside the tutor's own `tutors/<id>/` folder. No storage key ever reaches the browser.

### 5. Make yourself an admin

Sign in once on the site, then run in the Neon SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

The dashboard then shows an "Admin area" button.

## Environment variables

Set these in `.env.local` locally and in **Vercel > Project > Settings > Environment Variables** (Production and Preview).

| Variable                                                 | Required                         | Where to find it                                                                                                                              |
| -------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_NAME`                                  | Yes                              | Brand name, e.g. `TutorHaven`                                                                                                                 |
| `NEXT_PUBLIC_SITE_URL`                                   | Yes                              | Production URL, e.g. `https://tutorhaven.lk`                                                                                                  |
| `NEXT_PUBLIC_SITE_TAGLINE`                               | Yes                              | e.g. `Find trusted tutors near you`                                                                                                           |
| `NEXT_PUBLIC_CONTACT_EMAIL`                              | Yes                              | Public contact email                                                                                                                          |
| `NEXT_PUBLIC_DEFAULT_LOCALE`                             | Yes                              | `en-LK`                                                                                                                                       |
| `DATABASE_URL`                                           | For real data                    | Neon Console > Connect, pooled connection string (host contains `-pooler`)                                                                    |
| `DATABASE_URL_UNPOOLED`                                  | Optional                         | Same page, direct connection string. Used by `npm run db:push` when set                                                                       |
| `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`          | For sign-in, dashboard and admin | Neon Console > Auth; the secret is any 32+ random characters                                                                                  |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`             | For photo and document uploads   | Neon Console > Storage > access keys. Server only; never prefix them with `NEXT_PUBLIC_`                                                      |
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION`                      | For photo and document uploads   | The storage endpoint of the project's main branch, and its region (e.g. `ap-southeast-1`)                                                     |
| `STORAGE_PUBLIC_URL`                                     | Optional                         | Serve photos from another address (a CDN in front of the bucket, for example). Defaults to `AWS_ENDPOINT_URL_S3`                              |
| `RESEND_API_KEY`, `EMAIL_FROM`                           | Optional                         | Sends "profile approved / needs changes", "new message from a parent" and "verified / not verified" emails                                    |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Optional                         | Cloudflare Turnstile on the report, message and review forms. Both must be set; without them the forms use only the honeypot and hourly limit |
| `IP_HASH_SALT`                                           | Optional                         | Any long random string. Salts the daily IP hash used for the hourly limit; falls back to `NEON_AUTH_COOKIE_SECRET`                            |
| `INDEXNOW_KEY`                                           | Optional                         | Any 8 to 128 letters, digits or dashes (e.g. a UUID). When set, Bing and Yandex are pinged whenever a tutor profile changes; see below        |

`NEXT_PUBLIC_*` values are baked in at build time, so redeploy after changing them.

## Deploying on Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, default build settings).
2. Add the environment variables above.
3. Optional: Settings > Functions > Function Region: `bom1` (Mumbai) or `sin1` (Singapore), the same region as Neon.
4. Deploy. The build reads live tutors from Neon; with an empty database it still builds and every tutor page simply 404s until the first tutor is approved.

## Testing the full flow after deploy

1. `/join` > **Create your free profile** > sign in with Google or email.
2. Fill the 4 steps, upload a photo, then **Send for review** on the dashboard.
3. Make your account an admin (SQL above), open `/admin`, and approve the profile.
4. The profile appears at `/tutor/<your-link>`, on its subject and town pages, on the map and in the sitemap. Tapping Call or WhatsApp there shows up in the dashboard stats.
5. On the profile, use **Send a message**: it appears in `/dashboard/enquiries` (and in the tutor's email when Resend is set up). A tutor with no account email (one an admin added) can't sign in, so their messages wait in `/admin/messages` for an admin to forward on WhatsApp, and the site's contact email gets a copy when Resend is set up.
6. Use **Write a review**, then approve it in `/admin/reviews`: the stars appear on the profile and cards.
7. In `/dashboard/verification`, upload a PDF or photo, then approve it in `/admin/verification`: the Verified badge appears.
8. Use **Report this profile** three times to see it hidden automatically, then restore it from `/admin`.

## After launch: search engines

1. **Google Search Console**: add the domain property, then under **Sitemaps** submit `https://<your-domain>/sitemap.xml`. It is a sitemap index that lists three child sitemaps (pages, landing pages, tutors), so you only submit one URL.
2. **Bing Webmaster Tools**: import the site from Search Console (one click), or add it and submit the same sitemap URL.
3. **IndexNow (optional)**: set `INDEXNOW_KEY` in Vercel and redeploy. Check `https://<your-domain>/indexnow-key.txt` shows the key. From then on every approval, suspension or edit of a live profile pings IndexNow, so Bing and Yandex recrawl the profile within minutes. Google does not use IndexNow; it reads the sitemap.
4. **Housekeeping (monthly, or with pg_cron)**: `select public.prune_old_events(); select public.prune_search_demand();` keeps the tracking and search tables small.
5. **Search demand**: check `/admin/search-demand` every week or two. Searches with no results are towns and subjects parents want but the site cannot serve yet: recruit tutors there first.
6. **Daily SEO progress log**: the GitHub Actions workflow `SEO progress log` (`.github/workflows/seo-progress.yml`) runs at 00:30 Colombo time and saves one row per day to `public.seo_progress`: live tutors, profile completeness, subject and town coverage, views and contact taps, searches, reviews, enquiries, sitemap URL counts, home page status and speed. Zero means none; empty (null) means it could not be measured that day. If a run is skipped, the next one fills the missing days (up to 14) with that day's activity. Setup: add the repository secret `DATABASE_URL` (GitHub: **Settings > Secrets and variables > Actions > New repository secret**) with the Neon connection string for `neondb_owner`, direct host (no `-pooler`). Optional repository variable `SITE_URL` if the site moves to its own domain. Read the log in the Neon SQL editor: `select * from public.seo_progress order by day desc;`. Tests: `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/tests/seo_progress_checks.sql` (rolled back, safe anywhere).

### Optional: Cloudflare Turnstile

1. In the Cloudflare dashboard, open **Turnstile > Add widget**, add your domain (and `localhost` for testing), mode **Managed**.
2. Copy the site key into `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret key into `TURNSTILE_SECRET_KEY` in Vercel, then redeploy.
3. The widget then shows on the report, message and review forms only (these pages are not indexed). Other public pages still load no extra JavaScript.
