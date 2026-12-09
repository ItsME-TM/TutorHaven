import "@testing-library/jest-dom/vitest";

// Brand settings used by every test that imports lib/site.ts. Always set (not ??=)
// so tests do not depend on the real brand values CI or .env.local provide.
process.env.NEXT_PUBLIC_SITE_NAME = "TestHaven";
process.env.NEXT_PUBLIC_SITE_URL = "https://example.test";
process.env.NEXT_PUBLIC_SITE_TAGLINE = "Find trusted tutors near you";
process.env.NEXT_PUBLIC_CONTACT_EMAIL = "hello@example.test";
process.env.NEXT_PUBLIC_DEFAULT_LOCALE = "en-LK";
