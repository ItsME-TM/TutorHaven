import { sitemapIndexXml } from "@/lib/seo/sitemap-index";

/** Sitemap index: robots.txt and Search Console point here. */
export function GET() {
  return new Response(sitemapIndexXml(), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
