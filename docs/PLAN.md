# TutorHaven.lk: development plan (v2)

> **Update, December 2026:** the app moved from Supabase to Neon (Postgres, Neon Auth and Object Storage). Where this plan says Supabase, read Neon; the README has the current setup. The data model, RLS rules and migrations are unchanged and now live in `db/`.

Dec 3, 2026 · @Mr TM

## Summary and goals

**TutorHaven.lk** (brand name, read from an environment variable so it can change without code edits; check the domain is free before buying) is an SEO-first directory where Sri Lankan tutors, especially small local tuition classes, get a fast public profile that ranks in Google for searches like "maths tuition Kandy" or "O/L science class Gampaha", plus an interactive Sri Lanka map where parents find tutors near them. It launches island-wide and completely free; paid plans and payments come later. The stack is Next.js (App Router) on Vercel with Supabase for database, auth and storage, built by you with Claude Code.

**What changed in v2:** brand name chosen, everything free (payments moved to a later phase), island-wide launch, a new interactive map section, in-person vs online left open in the data model, and a Claude Code build guide with ready-to-paste prompts per phase.

**Who it serves**

- **Tutors:** individual teachers and small classes with no website, today relying on banners, Facebook posts and word of mouth.
- **Students and parents:** people searching Google (mostly on phones) for a class by subject, grade, exam (Grade 5 scholarship, O/L, A/L), language medium and town.

**Why it can rank**

Each tutor gets a crawlable page with unique content, and every subject + city combination gets a landing page that lists real tutors. Google rewards pages that answer local intent with real listings, structured data and fast load times. The directory's own domain authority then lifts every profile on it.

**Success measures for the first 6 months**

| Measure | Target |
| --- | --- |
| Approved tutors | 50 in the first 2 months, 200+ by month 6 |
| Pages indexed in Google Search Console | 300+ |
| Monthly organic clicks | 1,000+ by month 6 |
| Contact clicks (call, WhatsApp) per tutor per month | 5+ |
| Districts with at least 3 live tutors | 15 of 25 |
| Lighthouse mobile performance score | 90+ on profile and landing pages |

## MVP scope and features

The MVP is three things: a tutor can publish a good profile in 10 minutes, a parent can find and contact that tutor from Google in two taps, and an admin can approve or reject profiles. Everything else waits.

**Tutor side (MVP)**

1. Sign up with phone OTP or Google, then a 4-step onboarding wizard: basics, subjects and grades, locations and class types, photo and bio.
2. Profile fields: display name, headline, photo, bio (300 to 1,500 characters), qualifications, years of experience, subjects with grade levels and exam (Grade 5, O/L, A/L, Cambridge/Edexcel, university, languages, music, IT), syllabus (local, Cambridge, Edexcel), teaching medium (Sinhala, Tamil, English), class types (individual, group, mass class, online, home visits; optional until you decide how to handle in-person vs online), towns and class venues, fee range in LKR (optional), weekly timetable text, phone, WhatsApp, Facebook/YouTube links.
3. Choose a short public URL slug, e.g. `/tutor/nimal-perera-maths-kandy`.
4. Dashboard: profile completeness score with tips, status (draft, pending review, live, suspended), view and contact-click counts for the last 30 days, and a share kit (profile link, QR code).
5. Edit profile anytime; edits to a live profile stay live but are spot-checked by admin.

**Student and parent side (MVP)**

1. Home page with a search box (subject, town) and links to popular subjects, plus the clickable district map of Sri Lanka and a link to the full interactive map.
2. Landing pages per subject, per town, and per subject + town, listing matching tutors as cards.
3. Filters on listing pages: grade/exam, medium, class type, online only. Filters change the query string and are marked `noindex` to avoid duplicate pages.
4. Tutor profile page with Call and WhatsApp buttons (tracked clicks), class locations, subjects table, FAQ, and a "Report this profile" link.
5. No student accounts in the MVP. Contact goes straight to the tutor by phone or WhatsApp.

**Admin (MVP)**

1. Review queue for new and flagged profiles: approve, reject with a reason, suspend.
2. Manage taxonomy: subjects, grades, districts, towns (with Sinhala and Tamil names).
3. See counts of tutors by district and status.

**Phase 2 and later (not in MVP)**

- Student reviews and star ratings (needs moderation and anti-fake controls first).
- Enquiry form with email/SMS notification instead of only phone and WhatsApp.
- Tutor blog posts or study notes (strong for SEO, but needs moderation).
- Featured placement, verified badge, class schedule calendar, promo video embed.
- Sinhala and Tamil versions of the whole UI.
- Institute (tuition class centre) profiles that group several tutors.
- Mobile app. Not needed: the site is mobile-first and Google traffic arrives on the web.

## Data model (Supabase Postgres)

One Postgres database with 14 tables (online teaching is a class type, not its own table). Taxonomy (subjects, towns) lives in tables, not enums, so new subjects and towns become new landing pages without a deploy. All ids are `uuid` except taxonomy tables, which use `smallint` plus a unique `slug`.

| Table | Purpose | Key columns |
| --- | --- | --- |
| `profiles` | One row per auth user | `id` (= `auth.users.id`), `role` (tutor, admin), `full_name`, `phone`, `created_at` |
| `tutors` | Public tutor profile | `id`, `user_id` → profiles, `slug` (unique), `display_name`, `headline`, `bio`, `photo_path`, `years_experience`, `qualifications` (text), `mediums` (text\[\]: si, ta, en), `class_types` (text\[\]), `fee_min_lkr`, `fee_max_lkr`, `phone_public`, `whatsapp`, `facebook_url`, `youtube_url`, `status` (draft, pending, live, rejected, suspended), `reject_reason`, `plan_code (default free`), `completeness` (0 to 100), `published_at`, `updated_at` |
| `subjects` | Taxonomy | `id`, `slug` (e.g. `combined-maths`), `name_en`, `name_si`, `name_ta`, `category` |
| `levels` | Grade or exam | `id`, `slug` (`grade-5-scholarship`, `ol`, `al`, `cambridge-igcse` …), `name_en`, `name_si`, `name_ta`, `sort` |
| `districts` | 25 districts | `id`, `slug`, `name_en`, `name_si`, `name_ta`, `province` |
| `towns` | Cities and towns | `id`, `district_id`, `slug` (unique), `name_en`, `name_si`, `name_ta`, `l``ocation (PostGIS geography point)` |
| `tutor_subjects` | Many-to-many | `tutor_id`, `subject_id`, `level_id`, primary key on all three |
| `tutor_locations` | Where they teach | `id`, `tutor_id`, `town_id`, `venue_name`, `address_line`, `is_home_visit`, venue\_location (optional point), show\_exact\_location (bool) |
| `tutor_online` | Online flag | fold into `tutors.class_types` containing `online`; listed under a virtual "Online" location |
| `plans` | Later (paid phase): pricing catalogue | `id`, `code` (free, basic, pro), `price_lkr`, `period_months`, `features` (jsonb), `active` |
| `subscriptions` | Later: a tutor's plan | `id`, `tutor_id`, `plan_id`, `status` (active, past\_due, cancelled, expired), `current_period_end`, `payhere_subscription_id` |
| `payments` | Later: every PayHere notification | `id`, `tutor_id`, `subscription_id`, `order_id` (unique), `payhere_payment_id`, `amount_lkr`, method (payhere or manual), slip\_path, `status_code`, `raw` (jsonb), `created_at` |
| `events` | Views and contact clicks | `id` (bigint), `tutor_id`, `type` (view, call, whatsapp), `page` (profile, listing), `created_at`. Roll up daily into `tutor_stats_daily` to keep the table small |
| `reports` | Abuse reports | `id`, `tutor_id`, `reason`, `details`, `reporter_contact`, `status` (open, closed), `created_at` |
| `audit_log` | Admin actions | `id`, `actor_id`, `action`, `target_type`, `target_id`, `note`, `created_at` |

**Indexes and helpers**

- `tutors(status, published_at desc)`, unique `tutors(slug)`.
- `tutor_subjects(subject_id, level_id)`, `tutor_locations(town_id)` for landing-page queries.
- A full-text `tsvector` column on `tutors` (name, headline, bio) with a GIN index for site search. Add `pg_trgm` for typo-tolerant name search.
- A database view `landing_pages` = distinct (subject, town) pairs with at least 1 live tutor. It drives the sitemap and `generateStaticParams`.
- Post`GIS functions tutor_counts_by_district and map_points for the map (see the map` section).
- Trigger to recompute `completeness` and `updated_at` on every tutor update.

**Migrations:** keep every change as a SQL file in `supabase/migrations` and apply with the Supabase CLI. Generate TypeScript types with `supabase gen types` after each migration. Seed taxonomy (all 25 districts, about 300 towns island-wide with coordinates, about 40 subjects, 8 levels) from a CSV.

## Auth, RLS and storage

Row Level Security is on for every table, the public site reads only live tutors through the anon key, and anything that changes money or status runs on the server with the service-role key.

**Auth**

- Supabase Auth with two sign-in methods: Google OAuth and email magic link in the MVP. Add phone OTP later; it needs an SMS provider (e.g. a local gateway such as Notify.lk or Twilio) and costs per message, so start with email and Google.
- Use `@supabase/ssr` so the session cookie works in Server Components, Route Handlers and middleware.
- A database trigger creates the `profiles` row on sign-up with `role = 'tutor'`. Admin role is set by hand in SQL, never from the client.
- Students do not sign in.

**RLS policies**

| Table | Anyone (anon) | Tutor (owner) | Admin |
| --- | --- | --- | --- |
| `tutors` | select where `status = 'live'` | select, insert, update own row; cannot change `status`, `plan_code`, `slug` after live | all |
| `tutor_subjects`, `tutor_locations` | select if parent tutor is live | insert, update, delete where parent `user_id = auth.uid()` | all |
| `subjects`, `levels`, `districts`, `towns`, `plans` | select | select | all |
| `subscriptions`, `payments` | none | select own | all (writes only via service role) |
| `events` | insert only, through a rate-limited server route | select own rollups | all |
| `reports` | insert only, through a server route with captcha | none | all |
| `profiles`, `audit_log` | none | select own profile | all |

Protected columns: a `BEFORE UPDATE` trigger rejects changes to `status``  and plan_code ` unless the caller is admin or service role. RLS alone cannot restrict columns well, so the trigger is the safety net.

Admin check: a SQL helper `is_admin()` reads `profiles.role` and is used inside policies. Mark it `security definer` with a fixed `search_path`.

**Storage**

- Bucket `tutor-photos`, public read. Path `tutors/{tutor_id}/avatar-{timestamp}.webp`. Write policy: only the owner can upload to their own folder.
- Resize and convert on upload (client-side to max 800 px WebP before upload, about 60 KB) so the free 1 GB lasts for thousands of tutors.
- Bucket `verification-docs` (phase 2), private, for certificates used for the verified badge. Admin reads via signed URLs.
- Serve photos through `next/image` with the Supabase storage domain allowed, so pages get sized, lazy-loaded images.

## Next.js architecture

Use the Next.js App Router with TypeScript and Tailwind. Public pages are statically generated and refreshed on demand (ISR), so Google and phones get plain HTML from the CDN in well under a second. The dashboard and admin are dynamic and never indexed.

**Routes**

| Route | Rendering | Indexed | Notes |
| --- | --- | --- | --- |
| `/` | Static, revalidate hourly | Yes | Search box, popular subjects, districts, newest tutors |
| `/tutor/[slug]` | ISR, on-demand revalidate on save | Yes | The core page. 404 unless live |
| `/[subject]` e.g. `/maths-tuition` | ISR | Yes | All live tutors for that subject, grouped by district |
| `/[subject]/[town]` e.g. `/maths-tuition/kandy` | ISR | Yes, only if 1+ tutor | Main money page for local search |
| `/[subject]/[town]/[level]` e.g. `/maths-tuition/kandy/al` | ISR | Only if 3+ tutors | Avoid thin pages |
| `/tuition-in/[town]` | ISR | Yes | All subjects in one town |
| `/district/[district]` | ISR | Yes | Links down to towns |
| `/online/[subject]` | ISR | Yes | Online classes, island-wide |
| `/search?q=` | Dynamic | No (`noindex, follow`) | Site search |
| `/join`, `/pricing`, `/about`, `/contact`, `/privacy`, `/terms` | Static | Yes | Tutor acquisition and trust pages |
| `/dashboard/*` | Dynamic, auth required | No | Onboarding wizard, edit profile, stats, share kit |
| `/admin/*` | Dynamic, admin only | No | Review queue, taxonomy, payments |
| `/api/payhere/notify` | Route Handler | n/a | Later: PayHere callback (paid phase) |
| `/api/track` | Route Handler | n/a | View and contact-click events |
| `/sitemap.xml`, `/robots.txt` | `sitemap.ts`, `robots.ts` | n/a | Generated from the database |
| /map | Static shell + client map | Yes | Interactive map; SVG district map server-rendered, MapLibre loaded client-side |
| /api/map/points | Route Handler, cached 10 min | n/a | GeoJSON pins for the visible map area and filters |

Slug design: subject slugs end in `-tuition` or `-classes` (whichever people actually search, checked in Google Search Console after launch). Keep every URL lowercase, hyphenated, English, with no trailing slash.

**Data access and caching**

- Server Components fetch from Supabase with the anon key on public pages, wrapped in `unstable_cache` or `fetch` cache tags such as `tutor:{id}`, `subject:{slug}`, `town:{slug}`.
- When a tutor saves or an admin approves, a Server Action updates the row and calls `revalidateTag` for that tutor and for every subject/town page they appear on. Pages update within seconds, with no full rebuild.
- `generateStaticParams` pre-builds all live tutors and all landing pages that have tutors; anything new is built on first request and then cached.
- Mutations go through Server Actions with `zod` validation. No client-side writes to Supabase except the photo upload.

**Project structure**

```
app/
  (public)/page.tsx, tutor/[slug]/, [subject]/[town]/[level]/, tuition-in/[town]/, district/[district]/, online/[subject]/
  (auth)/login/, auth/callback/
  dashboard/  (layout checks session)
  admin/      (layout checks is_admin)
  api/payhere/notify/route.ts, api/track/route.ts
  sitemap.ts, robots.ts
components/  ui/, tutor-card, profile-sections, filters, json-ld
lib/         supabase/{server,client,admin}.ts, seo/, payhere/, validation/
supabase/    migrations/, seed/
```

**Libraries:** Tailwind CSS and shadcn/ui for components, `zod` and `react-hook-form` for forms, `next-intl` later for Sinhala/Tamil UI, Vercel Analytics or Plausible for traffic, Sentry free tier for errors, Resend for transactional email (approval, rejection), MapLibre GL JS with OpenFreeMap tiles for the map.

**Brand settings from environment variables**

The brand name and related details live in environment variables, so a rename later means changing the values and redeploying, with no code edits.

| Variable | Example value | Used in |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_NAME` | `TutorHaven` | Header, footer, page title template, JSON-LD `Organization` and `WebSite`, Open Graph images, email sender name |
| `NEXT_PUBLIC_SITE_URL` | `https://tutorhaven.lk` | Canonical URLs, sitemap, robots, Open Graph URLs, links in emails |
| `NEXT_PUBLIC_SITE_TAGLINE` | `Find trusted tutors near you` | Home page subtitle and meta description |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `hello@tutorhaven.lk` | Contact page, footer, privacy policy |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | `en-LK` | `<html lang>`, Open Graph locale |

- One file, `lib/site.ts`, reads these once, checks them with zod (the build fails if one is missing) and exports a `site` object. Every component uses `site.name`, never the literal text.
- Commit `.env.example` with these keys; keep real values in `.env.local` and in Vercel's Environment Variables settings.
- `NEXT_PUBLIC_` values are baked in at build time, so a change needs a redeploy. That is fine for a brand name.
- Two places cannot read env and must be updated by hand on a rename: Supabase Auth email templates (in the Supabase dashboard) and the logo image file.

## SEO strategy

The ranking plan rests on four things: a unique, rich page per tutor; a landing page for every subject + town pair that has real tutors; clean technical SEO (schema, sitemaps, speed); and steady backlinks from the tutors themselves. Expect 3 to 6 months before meaningful Google traffic on a new domain.

**1. Tutor profile pages**

- Title: `{Name} – {Main subject} Tuition in {Town} | {Grade/Exam} | {Site}` (under 60 characters where possible).
- Meta description built from headline, subjects, towns and medium, about 150 characters, with a call to action ("Call or WhatsApp").
- One `h1` with name and main subject. Sections with `h2`: About, Subjects and grades (a real HTML table), Class locations, Fees and timetable, FAQ.
- Unique text is what makes a page rank. Require a 300+ character bio and show tutors examples. Add an auto-written but varied summary paragraph ("Nimal teaches A/L Combined Maths in Sinhala medium at Kandy and Peradeniya…") so even short profiles have substance.
- FAQ block generated from data: "Does Nimal offer online classes?", "What are the fees?", "Which medium?". Shown on the page (not hidden).
- Internal links: breadcrumb (Home › Maths tuition › Kandy › Nimal), links to each subject/town page the tutor appears in, and "Other maths tutors near Kandy" (up to 6).
- Canonical URL is the clean slug. If a tutor renames their slug, keep the old one in a `slug_history` table and 301-redirect it.

**2. Landing pages (programmatic SEO)**

- Pattern: subject, subject + town, subject + town + level, all subjects in a town, online + subject, district.
- Each page has: an `h1` such as "Combined Maths Tuition in Kandy", a 2 to 3 sentence intro written per subject plus a data line ("12 tutors, 8 Sinhala medium, 3 online"), the tutor cards, links to nearby towns and related subjects, and an FAQ.
- Thin-content rule: a page with 0 live tutors returns 404 (or is left out of the sitemap and marked `noindex` if linked). Level sub-pages need 3+ tutors. This protects the whole site from being seen as a doorway-page farm.
- Order tutors by profile completeness, then newest. Once paid plans exist, paid placement can be added on top, but free tutors always stay listed so pages stay useful.

**3. Structured data (JSON-LD)**

- Profile page: `Person` (name, image, jobTitle "Tutor", knowsAbout = subjects, knowsLanguage, sameAs = Facebook/YouTube) combined with `LocalBusiness` subtype `EducationalOrganization` or `ProfessionalService` for a tutor with a fixed class venue (name, address, geo, telephone, areaServed, priceRange). Add `Service`/`Offer` per subject.
- `BreadcrumbList` on every public page.
- `FAQPage` on profile and landing pages. Google shows FAQ rich results only for a few authoritative sites now, but the markup still helps search engines and AI answers understand the page.
- Landing pages: `ItemList` of the tutor profile URLs.
- Home: `WebSite` with `SearchAction`, and `Organization` with logo.
- Add `AggregateRating` only once real reviews exist (phase 2). Fake or self-written ratings break Google's rules.
- Validate every template in Google's Rich Results Test before launch.

**4. Sitemaps and indexing**

- `app/sitemap.ts` generates a sitemap index split by type: tutors, landing pages, static pages. Each entry has `lastModified` from `updated_at`.
- `robots.ts` allows everything except `/dashboard`, `/admin`, `/api`, `/search`.
- Verify the domain in Google Search Console and Bing Webmaster Tools on day one, submit the sitemap, and use URL Inspection to request indexing of each new tutor in the first months.
- Filtered URLs (`?medium=si`) get a canonical pointing to the clean page.

**5. Languages: Sinhala, Tamil, English**

- Many parents search in English even when the class is Sinhala medium ("maths class kandy", "a/l physics class"), but a growing share search in Sinhala or Tamil script and Singlish ("ganitha panthi").
- MVP: English UI and URLs, but store Sinhala and Tamil names for every subject and town and print them on the page ("Kandy / මහනුවර / கண்டி"; "Combined Maths / සංයුක්ත ගණිතය"). Tutors can write their bio in any language. That alone captures many native-script searches.
- Phase 2: full localized routes `/si/...` and `/ta/...` with translated templates and `hreflang` tags (`en-LK`, `si-LK`, `ta-LK`, `x-default`). Only launch a language version where the page content is truly translated; machine-translated boilerplate around English tutor bios adds little.
- Load Noto Sans Sinhala and Noto Sans Tamil through `next/font` with `display: swap`, subset to what is needed.

**6. Page speed and Core Web Vitals**

- Targets: LCP under 2.5 s on a mid-range Android over 4G, CLS under 0.1, INP under 200 ms.
- Static HTML from the CDN, minimal client JavaScript on public pages (Server Components, no heavy UI library on the client), `next/image` with fixed sizes, WebP photos about 60 KB, system font stack for English text.
- Vercel's edge network serves Sri Lanka from nearby regions (Mumbai or Singapore). Put the Supabase project in the Mumbai (ap-south-1) or Singapore region to keep database calls short.

**7. Off-page and growth**

- Give every tutor a share kit: their profile link, a QR code to print on banners and leaflets, and a WhatsApp status image. Tutors linking from Facebook pages and YouTube channels builds backlinks and brand searches.
- Create a Google Business Profile for the directory itself; encourage tutors with a fixed venue to create their own and link to their profile page.
- Publish helpful articles: "How to choose an A/L Physics class", exam date calendars, "Grade 5 scholarship cut-off marks by district". These attract links and searches that a profile page cannot.
- Track: Search Console impressions and clicks per page type, and contact clicks per tutor.

**How a tutor ranks in Google through the platform**

Two routes. Their own profile page ranks for their name and for long-tail searches ("physics class Kurunegala sinhala medium"). And the subject + town landing pages rank for broader searches, sending visitors to the tutor cards listed there. Both depend on the site gaining authority over time, which is why the share kit and content matter.

## Interactive Sri Lanka map

The map is a second way in, next to search: a parent sees all of Sri Lanka, taps a district, and sees tutors near them. Build it in two layers so it stays fast and helps SEO instead of hurting it.

**Layer 1: district map (server-rendered SVG)**

- An SVG of the 25 districts drawn from open boundary data ([HDX Sri Lanka administrative boundaries](https://data.humdata.org/dataset/cod-ab-lka), simplified with mapshaper to about 50 to 100 KB).
- Each district is shaded by its number of live tutors and is a real `<a href="/district/kandy">` link, so Google can crawl it. Hover or tap shows "Kandy: 34 tutors".
- Rendered in a Server Component, so it needs no JavaScript and no map tiles. Use it on the home page, `/map`, and as a mini-map on subject pages (shaded by tutors of that subject).

**Layer 2: zoomable tutor map (client-side)**

- Page `/map` (and `/map?subject=physics&level=al`). MapLibre GL JS loaded with `next/dynamic` and `ssr: false`, so it never slows the SEO pages.
- Clustered pins that split as you zoom in. Tap a pin to see a small tutor card with a link to the profile.
- Filters: subject, grade/exam, medium. A list panel beside the map (below it on phones) shows the tutors in the current view, in sync with the map.
- "Near me" button: browser geolocation, then the list is sorted by distance. The location stays in the browser; it is never stored.
- Later filter: in-person vs online, once you decide how to model it. Online tutors appear in a separate "Teaches online, island-wide" list rather than as pins.

**Privacy of tutor locations**

- Default pin = the town's centre, nudged slightly so several tutors in one town do not stack. No home addresses on the map.
- A tutor can choose to show the exact class venue (a hall or institute), and only then does the pin use the venue's coordinates.

**Data and API**

- Enable the PostGIS extension in Supabase. `towns` gets a `location geography(Point)`; `tutor_locations` gets an optional `venue_location` plus `show_exact_location` (bool).
- Town coordinates come from [GeoNames](https://www.geonames.org/) Sri Lanka data (free, CC BY), imported once with the seed script.
- SQL functions called over Supabase RPC: `tutor_counts_by_district(subject, level)` for Layer 1, and `map_points(min_lng, min_lat, max_lng, max_lat, subject, level, medium)` returning GeoJSON for Layer 2.
- A Route Handler `/api/map/points` wraps the RPC with a 10-minute cache, so map browsing barely touches the database.

**Map tiles (the background map)**

- Use [OpenFreeMap](https://openfreemap.org/) vector tiles with MapLibre: free, no API key, OpenStreetMap data. Show the OSM attribution.
- Fallback: host a Sri Lanka extract as a single Protomaps PMTiles file on Supabase Storage or Cloudflare R2 (free tier), which removes any third-party tile dependency.
- Avoid MapTiler's free plan for production: it allows 5,000 map sessions a month and is meant for [non-commercial use](https://www.maptiler.com/cloud/pricing/); paid starts at USD 30 a month. Avoid Google Maps for now because it needs billing set up.

**Done means:** the district map renders with no JavaScript, `/map` loads in under 3 seconds on a mid-range phone over 4G, pins never show a home address, and every pin links to a crawlable profile page.

## Free for now, paid plans later

Everything is free at launch: every approved tutor gets every feature. Paid plans and PayHere are a later phase, after the features are built, tested and tutors are using the site.

To make that later step easy, build these hooks now and nothing more:

- A `plan_code` column on `tutors`, default `'free'`. Every feature check in code goes through one helper, `canUse(tutor, 'feature')`, which today always returns true.
- Keep the payment tables (`plans`, `subscriptions`, `payments`) out of the database until the paid phase. Adding them later is one migration.
- Record `published_at` for every tutor so early tutors can later get an "Early member" badge or a discount as a thank-you.

When it is time for paid plans, the earlier research still applies: [PayHere](https://www.payhere.lk/fees) Lite has no monthly fee and charges 3.30% per payment with recurring billing included, and needs a registered business for the merchant account. Plan ideas, the signature-checked notify handler and the manual bank-transfer fallback are in the "Later" list at the end of the phases.

## Admin and moderation

Every new profile is reviewed by a person before it goes live. At 20 to 200 tutors that is a few minutes a day, and it is the cheapest way to keep spam, fake tutors and inappropriate content off pages that Google is judging.

**Review checklist for a new profile**

- Real person: photo looks genuine, name matches, phone number answers (a quick WhatsApp message to confirm works well).
- Bio is original, not copied from another site, and has no prohibited claims (guaranteed results, exam paper leaks).
- Subjects, towns and fees are plausible. Slug is clean.
- Approve, or reject with a reason chosen from a list plus a note. The tutor gets an email and can fix and resubmit.

**Ongoing moderation**

- Edits to live profiles go live immediately, but changes to name, photo or bio put the profile in a "recheck" list for the admin.
- "Report this profile" on every page (reason + optional contact, protected by Cloudflare Turnstile captcha). Three open reports auto-hide the profile until reviewed.
- A simple word filter on bios for phone numbers of other people, links to unrelated sites, and abusive words.
- Suspend and restore, with every action written to `audit_log`.

**Admin screens**

1. Queue: pending, recheck, reported. One-click approve or reject.
2. Tutors: search, filter by status and plan, open profile, read-only preview.
3. Taxonomy: add subjects, levels, towns, with Sinhala and Tamil names. Adding a town or subject automatically creates its landing pages once tutors use it.
4. Map check: all tutor pins on one map, to spot wrong towns or locations.
5. Overview: tutors by status, tutors per district, new sign-ups per week, top pages from Search Console (link out).

**Legal and trust pages**

Privacy policy (what data is shown publicly, how to delete an account) in line with Sri Lanka's Personal Data Protection Act No. 9 of 2022, terms of use, and a clear note that the platform lists tutors but does not employ or vet their teaching. Tutors must be able to delete their profile and data from the dashboard.

## Hosting, tooling and monthly costs

While everything is free and you are building and testing, the running cost is about the price of a domain. Move Supabase to Pro (USD 25 a month) before real tutors depend on the site, and Vercel to Pro (USD 20 a month) when you start charging.

| Item | Build and free launch | When paid plans start | Notes |
| --- | --- | --- | --- |
| Vercel (hosting, CDN, ISR) | Hobby, USD 0 | Pro, USD 20 / month | [Hobby](https://vercel.com/docs/plans/hobby) is for personal, non-commercial use |
| Supabase (DB, auth, storage, PostGIS) | Free, USD 0 during build; Pro USD 25 / month from public launch | Pro | [Free](https://supabase.com/pricing): 500 MB DB, 1 GB storage, 5 GB egress, pauses after 1 week of inactivity |
| Domain (tutorhaven.lk or .com) | about USD 10 to 15 / year, price to confirm | same | Check availability first |
| Map tiles (OpenFreeMap) | USD 0 | USD 0 | Fallback: PMTiles file on Cloudflare R2 free tier |
| District boundaries (HDX), towns (GeoNames) | USD 0 | USD 0 | Open data, credit the sources on an About page |
| Email (Resend), captcha (Cloudflare Turnstile), errors (Sentry) | Free tiers | Free tiers |  |
| Claude Code | Your existing Claude plan | same |  |
| Google Search Console, Bing Webmaster | Free | Free | Day one |

Region: create the Supabase project in Mumbai (ap-south-1) or Singapore, and set Vercel functions to the same region (`bom1` or `sin1`).

## Phased milestones and task breakdown

Five phases over about 9 weeks of part-time work (10 to 15 hours a week), ending in an island-wide public launch with everything free. Each phase ends with its own tests passing, so nothing is left to test at the end. Paid plans, payments and the in-person vs online decision sit in a "Later" list.

&#91;embedded content: roadmap · 5 phases to a free launch\]

After launch, growth work runs continuously and the "Later" items are picked up one at a time.

**Phase 0: Setup (week 1)**

- [ ] Check and buy the domain (tutorhaven.lk or tutorhaven.com, or a fallback name)
- [ ] Create the GitHub repo and Next.js app (App Router, TypeScript, Tailwind, shadcn/ui, ESLint, Prettier), add `CLAUDE.md``, this plan as docs/PLAN.md, lib/site.ts and .env.example with the brand settings`
- [ ] Create the Supabase project (Mumbai or Singapore), install the Supabase CLI, run it locally with `supabase start`, enable PostGIS
- [ ] Vercel project linked to GitHub, preview deployment per branch
- [ ] Migrations and seed for taxonomy: 25 districts (with boundaries), about 300 towns with coordinates, about 40 subjects, 8 levels, all with Sinhala and Tamil names
- [ ] Test setup: Vitest for unit tests, Playwright for end-to-end, a SQL test file for RLS, GitHub Actions running lint, type check and tests on every push

Done when: the empty app deploys to Vercel, `supabase db reset` rebuilds the database with seed data, and CI is green.

**Phase 1: Tutor accounts and profiles (weeks 2 to 3)**

- [ ] Migrations: `profiles`, `tutors`, `tutor_subjects`, `tutor_locations`, triggers, RLS, protected-column trigger
- [ ] Auth: Google and email magic link with `@supabase/ssr`; middleware guarding `/dashboard` and `/admin`
- [ ] Onboarding wizard (4 steps) with Server Actions and zod; slug picker; town picker with search; optional venue pin on a small map
- [ ] Photo upload with client-side resize to WebP
- [ ] Dashboard: completeness score, status, edit, preview, submit for review, share kit (link and QR code)

Done when: RLS tests prove a tutor cannot see or edit another tutor's draft or change their own status, and a Playwright test signs up, completes the wizard and submits.

**Phase 2: Public SEO pages (weeks 4 to 5)**

- [ ] Tutor profile template: sections, FAQ, call and WhatsApp buttons, breadcrumb, related tutors
- [ ] Landing pages: subject, subject + town, subject + town + level, town, district, online
- [ ] `generateMetadata`, canonical URLs, dynamic Open Graph images
- [ ] JSON-LD: Person/LocalBusiness, BreadcrumbList, FAQPage, ItemList, WebSite
- [ ] `sitemap.ts`, `robots.ts`, thin-page rules, ISR with cache tags and `revalidateTag`
- [ ] Home, search, join, about, privacy, terms pages

Done when: every template passes Google's Rich Results Test, Lighthouse mobile is 90+, and empty landing pages return 404.

**Phase 3: Interactive map (weeks 6 to 7)**

- [ ] Simplify district boundaries to a small SVG/GeoJSON; server-rendered district map with tutor counts and links
- [ ] PostGIS columns and the `tutor_counts_by_district` and `map_points` functions; cached `/api/map/points`
- [ ] `/map` page: MapLibre with OpenFreeMap tiles, clustered pins, filters, synced list, "Near me"
- [ ] Location privacy: town-centre pins with a small offset unless the tutor chose to show a venue

Done when: the district map works with JavaScript off, `/map` loads under 3 seconds on a mid-range phone, and a test confirms no pin uses a home address.

**Phase 4: Admin, full testing and launch (weeks 8 to 9)**

- [ ] Admin: review queue with approve/reject emails, taxonomy editor, map check, reports, audit log
- [ ] Report-profile flow with Turnstile; view and contact-click tracking with daily rollup
- [ ] Full test pass: all Playwright flows on mobile size, RLS tests, Lighthouse CI on key pages, manual check in Sinhala and Tamil text
- [ ] Move Supabase to Pro; connect the domain; Search Console and Bing verified; submit sitemap
- [ ] Recruit the first tutors island-wide (Facebook tuition groups, WhatsApp, in person), help them write good bios, request indexing for each profile

Done when: the site is live on the domain, the first tutors are approved and indexed, and errors are reported to Sentry.

**Later (after launch, in any order)**

- [ ] Decide in-person vs online handling, then add the filter and map layer for it
- [ ] Paid plans: `plans`, `subscriptions`, `payments` tables; PayHere checkout and recurring billing; notify handler with signature check; manual bank-transfer fallback; expiry and reminder job; Vercel Pro
- [ ] Student reviews with moderation, enquiry form, verified badge
- [ ] Sinhala and Tamil UI with hreflang once there are 100+ tutors
- [ ] Two helpful articles a month; read Search Console monthly and improve weak titles

## Building it with Claude Code

Build one phase at a time, one task per Claude Code session, and commit after each task. Keep this plan in the repo so Claude Code always has the full picture.

**One-time setup**

1. Export this doc as Markdown and save it in the repo as `docs/PLAN.md`.
2. Create `CLAUDE.md` in the repo root with the starter below; Claude Code reads it at the start of every session.
3. Add the Supabase and Vercel CLIs, and put keys in `.env.local` (never commit it).

**Starter `CLAUDE.md`**

```markdown
# TutorHaven (brand name comes from env, see below)
SEO-first directory + interactive map of Sri Lankan tutors. Full plan: docs/PLAN.md

## Stack
Next.js App Router + TypeScript + Tailwind + shadcn/ui, Supabase (Postgres, PostGIS, Auth, Storage), Vercel.

## Rules
- Never hard-code the brand name, domain, tagline or contact details. Import them from lib/site.ts, which reads NEXT_PUBLIC_SITE_* env vars.
- Public pages are Server Components with ISR; keep client JS off public pages except the /map page.
- All writes go through Server Actions with zod validation. No direct client writes except photo upload.
- Every table has RLS. Schema changes only as new files in supabase/migrations; run `supabase gen types` after.
- Everything is free for now: feature checks go through lib/plans.ts canUse(), which returns true.
- Never show a tutor's home address or exact location unless show_exact_location is true.
- Every public page: generateMetadata, canonical URL, JSON-LD, breadcrumb.

## Commands
- dev: npm run dev | db: supabase start, supabase db reset
- test: npm run lint && npm run typecheck && npm test && npx playwright test

## Done means
Tests for the change pass, lint and types are clean, and the page works at 375px width.
```

**Prompts to paste, in order** (start each in plan mode, read the plan Claude Code proposes, then let it build)

1. "Read docs/PLAN.md and CLAUDE.md. Set up Phase 0: create the Next.js app, Tailwind, shadcn/ui, Vitest, Playwright and a GitHub Actions workflow. Add lib/site.ts that reads the brand settings from the NEXT\_PUBLIC\_SITE\_\* environment variables with zod validation, plus an .env.example, as in the brand settings part of the plan. Do not build features yet."
2. "Create Supabase migrations for districts, towns, subjects and levels exactly as in the data model section, enable PostGIS, and write a seed script that loads them from CSV files in supabase/seed. Include Sinhala and Tamil names."
3. "Implement Phase 1 migrations for profiles, tutors, tutor\_subjects and tutor\_locations with the RLS policies and protected-column trigger from the plan. Write SQL tests that prove the policies."
4. "Build Google and magic-link sign-in with @supabase/ssr and the middleware that protects /dashboard and /admin."
5. "Build the 4-step onboarding wizard and the dashboard from the MVP scope section, with a Playwright test for the full flow."
6. "Build the public tutor profile page with metadata, JSON-LD and ISR revalidation, following the SEO strategy section."
7. "Build the landing page templates, sitemap.ts and robots.ts with the thin-page rules."
8. "Build the server-rendered district map, then the /map page with MapLibre, clustering, filters and the privacy rules from the map section."
9. "Build the admin area from the admin section, then run the full test pass and fix what fails."

Tips: ask Claude Code to run the tests after each task, review the diff before committing, and start a fresh session for each new task so the context stays focused.

## Risks and mitigations

The biggest risk is not technical: it is slow Google traction on a new domain while tutors expect results quickly. Set expectations with early tutors (3 to 6 months) and give them the share kit so they bring their own traffic from day one.

| Risk | Impact | Mitigation |
| --- | --- | --- |
| New domain ranks slowly | Tutors see few contacts and lose interest | Share kit and QR codes drive direct traffic; map and articles attract visits; show tutors their view stats |
| Island-wide launch spreads tutors thin | Many towns with 0 or 1 tutor, so weak landing pages | Empty pages return 404; district pages carry the weight first; recruit in clusters (a few towns at a time) even though sign-up is open everywhere |
| Thin or duplicate landing pages | Google treats the site as low quality | 404/noindex empty pages; 3+ tutor rule for level pages; unique intro text per subject; real data lines |
| Tutor location exposed on the map | Safety and privacy complaint | Town-centre pins with offset by default; exact venue only by opt-in; never store or show home addresses; a test for it |
| Map slows the site | Worse Core Web Vitals, lower ranking | Map code only on /map, loaded client-side; district map is plain SVG; cached pin API |
| Free tile service changes terms | Map background stops loading | Keep the PMTiles fallback ready; tile URL in one config value |
| Fake or spam tutor profiles | Trust and ranking damage | Manual review, phone check, reports with auto-hide |
| Copied bios across tutors | Duplicate content | Duplicate-text check at review; auto-summary paragraph from structured data |
| Free tier limits or project pausing | Site down | Supabase Pro from public launch |
| Everyone used to free when paid plans arrive | Tutors leave | Say from day one that it is "free during launch"; give early tutors a lasting discount or badge |
| Personal data exposure | Legal and trust issue | Only tutor-chosen fields are public; RLS tests; privacy policy under PDPA 2022; delete-account button |
| AI-written code with hidden bugs | Security holes, broken pages | Plan mode before each task, review every diff, RLS and Playwright tests required by CLAUDE.md, CI on every push |
| Solo developer time | Phases slip | Scope is fixed; new ideas go to the Later list |

## Open questions for you

- [ ] Is tutorhaven.lk or tutorhaven.com available? If not, only the env values and the domain change. (Fallbacks: TutorNest.lk, TuitionMap.lk)
- [ ] Will you recruit tutors yourself in a few towns first, even though sign-up is open island-wide?
- [ ] In-person vs online: decide later, as you said; the data model already allows both
- [ ] Should I create the GitHub repo with the Phase 0 setup and the CLAUDE.md, or will you start it yourself in Claude Code?
