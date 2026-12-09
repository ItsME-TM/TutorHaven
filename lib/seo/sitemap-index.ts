import { absoluteUrl } from "@/lib/routes";

/** The child sitemaps listed in /sitemap.xml (served by app/sitemaps/sitemap.ts). */
export const SITEMAP_IDS = ["pages", "landing", "tutors"] as const;
export type SitemapId = (typeof SITEMAP_IDS)[number];

export function sitemapPath(id: SitemapId): string {
  return `/sitemaps/sitemap/${id}.xml`;
}

/** <sitemapindex> XML pointing at every child sitemap. */
export function sitemapIndexXml(): string {
  const entries = SITEMAP_IDS.map(
    (id) => `  <sitemap><loc>${absoluteUrl(sitemapPath(id))}</loc></sitemap>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</sitemapindex>",
    "",
  ].join("\n");
}
