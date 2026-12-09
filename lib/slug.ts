/** Public profile URL slugs: lowercase, hyphenated, English (plan: Next.js architecture). */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MIN = 3;
export const SLUG_MAX = 60;

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}

/** "Nimal Perera" + "Mathematics" + "Kandy" -> "nimal-perera-mathematics-kandy". */
export function suggestSlug(name: string, subject?: string, town?: string): string {
  return slugify([name, subject, town].filter(Boolean).join(" "));
}

/** Used by the build as a stand-in (lib/static-params.ts) or too generic to own. */
export const RESERVED_SLUGS = new Set([
  "placeholder",
  "admin",
  "dashboard",
  "login",
  "new",
  "edit",
]);

export function isValidSlug(slug: string): boolean {
  return (
    slug.length >= SLUG_MIN &&
    slug.length <= SLUG_MAX &&
    SLUG_PATTERN.test(slug) &&
    !RESERVED_SLUGS.has(slug)
  );
}
