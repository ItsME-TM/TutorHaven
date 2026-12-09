/**
 * With Cache Components, generateStaticParams must return at least one entry
 * or the build fails. A fresh database has no live tutors yet, so fall back
 * to one placeholder that the page turns into a 404 (it matches no real row).
 */
export const PLACEHOLDER_SLUG = "placeholder";

export function atLeastOne<T>(params: T[], placeholder: T): T[] {
  return params.length > 0 ? params : [placeholder];
}
