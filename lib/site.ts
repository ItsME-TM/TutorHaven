import { z } from "zod";

/**
 * Brand settings. The brand name, domain and contact details come from
 * NEXT_PUBLIC_SITE_* environment variables so the site can be renamed
 * without code edits. Every component must use `site.*`, never literal text.
 */
const siteSchema = z.object({
  name: z.string().trim().min(1, "is required"),
  url: z
    .url("must be a full URL, e.g. https://tutorhaven.lk")
    // Canonical URLs are built as `${site.url}/path`, so drop any trailing slash.
    .transform((value) => value.replace(/\/+$/, "")),
  tagline: z.string().trim().min(1, "is required"),
  contactEmail: z.email("must be a valid email"),
  defaultLocale: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/, "must look like en-LK"),
});

export type SiteSettings = z.infer<typeof siteSchema>;

type SiteEnv = Record<string, string | undefined>;

// Which environment variable feeds each setting, used in error messages.
const ENV_NAME_BY_FIELD: Record<keyof SiteSettings, string> = {
  name: "NEXT_PUBLIC_SITE_NAME",
  url: "NEXT_PUBLIC_SITE_URL",
  tagline: "NEXT_PUBLIC_SITE_TAGLINE",
  contactEmail: "NEXT_PUBLIC_CONTACT_EMAIL",
  defaultLocale: "NEXT_PUBLIC_DEFAULT_LOCALE",
};

function describeIssue(issue: z.core.$ZodIssue): string {
  const field = issue.path[0] as keyof SiteSettings;
  const envName = ENV_NAME_BY_FIELD[field];

  if (issue.code === "invalid_type") {
    return `${envName} is required`;
  }
  return `${envName} ${issue.message}`;
}

/** Validates raw env values and throws one readable error listing every problem. */
export function parseSiteSettings(env: SiteEnv): SiteSettings {
  const result = siteSchema.safeParse({
    name: env.NEXT_PUBLIC_SITE_NAME,
    url: env.NEXT_PUBLIC_SITE_URL,
    tagline: env.NEXT_PUBLIC_SITE_TAGLINE,
    contactEmail: env.NEXT_PUBLIC_CONTACT_EMAIL,
    defaultLocale: env.NEXT_PUBLIC_DEFAULT_LOCALE,
  });

  if (!result.success) {
    const problems = result.error.issues.map((issue) => `  - ${describeIssue(issue)}`);
    throw new Error(`Invalid brand settings (see .env.example):\n${problems.join("\n")}`);
  }

  return result.data;
}

// Each variable is referenced by its full name so Next.js can inline
// NEXT_PUBLIC_* values into client bundles at build time.
export const site = parseSiteSettings({
  NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SITE_TAGLINE: process.env.NEXT_PUBLIC_SITE_TAGLINE,
  NEXT_PUBLIC_CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL,
  NEXT_PUBLIC_DEFAULT_LOCALE: process.env.NEXT_PUBLIC_DEFAULT_LOCALE,
});
