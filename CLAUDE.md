@AGENTS.md

# TutorHaven (brand name comes from env, see below)

SEO-first directory + interactive map of Sri Lankan tutors. Full plan: docs/PLAN.md

## Stack

Next.js 16 App Router + TypeScript + Tailwind v4 + shadcn/ui (base-nova, Base UI), Neon (Postgres, Neon Auth, Object Storage), Vercel. Data access is plain SQL through lib/db (pg).
Next 16 has `cacheComponents` on: use `"use cache"` + `cacheTag()` / `revalidateTag()` for ISR-style caching (read `node_modules/next/dist/docs/` before using caching APIs).

## Rules

- Never hard-code the brand name, domain, tagline or contact details. Import them from lib/site.ts, which reads NEXT_PUBLIC_SITE_* env vars.
- Public pages are Server Components with cached rendering; keep client JS off public pages except the /map page and the small site-wide particle background (components/particle-background.tsx).
- The MapLibre worker is copied to public/vendor by `npm install` (scripts/copy-maplibre-worker.mjs); rerun `npm install` if the map says the worker failed to load.
- All writes go through Server Actions with zod validation, file uploads included. No direct client writes.
- Every table has RLS. Schema changes only as new files in db/migrations. Query as the right role: anonDb() on public pages, session.db (the signed-in user, RLS applies) in the dashboard and admin, serviceDb() only after checking the caller.
- Everything is free for now: feature checks go through lib/plans.ts canUse(), which returns true.
- Never show a tutor's home address or exact location unless show_exact_location is true.
- Every public page: generateMetadata, canonical URL, JSON-LD, breadcrumb.

## Commands

- dev: npm run dev | db: npm run db:push (applies db/neon-compat.sql, new migrations and the seed to DATABASE_URL; works on Neon or any local Postgres), npm run db:seed-sql (after editing seed CSVs)
- RLS checks: db/tests/rls_checks.sql (CI runs it on plain Postgres after npm run db:push)
- Without DATABASE_URL the app runs in demo mode on lib/data/sample-tutors.ts; sign-in also needs NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET
- test: npm run lint && npm run typecheck && npm test && npm run test:e2e
- format: npm run format

## Done means

Tests for the change pass, lint and types are clean, and the page works at 375px width.
