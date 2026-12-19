import { describe, expect, it } from "vitest";
import {
  checkSitemaps,
  childSitemapId,
  robotsListsSitemap,
  sitemapLocs,
} from "./seo-site-check.mjs";

const SITE = "https://example.test";

const INDEX = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${SITE}/sitemaps/sitemap/pages.xml</loc></sitemap>
  <sitemap><loc>${SITE}/sitemaps/sitemap/landing.xml</loc></sitemap>
  <sitemap><loc>${SITE}/sitemaps/sitemap/tutors.xml</loc></sitemap>
</sitemapindex>`;

function urlset(count: number): string {
  const urls = Array.from({ length: count }, (_, i) => `<url><loc>${SITE}/p/${i}</loc></url>`);
  return `<urlset>${urls.join("")}</urlset>`;
}

function fakeFetch(pages: Record<string, string | null>) {
  return async (url: string | URL) => pages[String(url)] ?? null;
}

describe("seo site check", () => {
  it("reads <loc> values", () => {
    expect(sitemapLocs("<loc> a </loc><loc>b</loc>")).toEqual(["a", "b"]);
    expect(sitemapLocs("<urlset></urlset>")).toEqual([]);
  });

  it("names child sitemaps", () => {
    expect(childSitemapId(`${SITE}/sitemaps/sitemap/landing.xml`)).toBe("landing");
    expect(childSitemapId(`${SITE}/somewhere`)).toBeNull();
  });

  it("finds the Sitemap line in robots.txt", () => {
    expect(robotsListsSitemap("User-Agent: *\nSitemap: https://x/sitemap.xml\n")).toBe(true);
    expect(robotsListsSitemap("User-Agent: *\nAllow: /\n")).toBe(false);
  });

  it("counts URLs per child sitemap and in total", async () => {
    const result = await checkSitemaps(
      SITE,
      fakeFetch({
        [`${SITE}/sitemap.xml`]: INDEX,
        [`${SITE}/sitemaps/sitemap/pages.xml`]: urlset(13),
        [`${SITE}/sitemaps/sitemap/landing.xml`]: urlset(0),
        [`${SITE}/sitemaps/sitemap/tutors.xml`]: urlset(4),
      }),
    );
    expect(result).toEqual({
      sitemap_urls: 17,
      sitemap_page_urls: 13,
      sitemap_landing_urls: 0,
      sitemap_tutor_urls: 4,
    });
  });

  it("leaves numbers null when a sitemap can't be read", async () => {
    const partial = await checkSitemaps(
      SITE,
      fakeFetch({
        [`${SITE}/sitemap.xml`]: INDEX,
        [`${SITE}/sitemaps/sitemap/pages.xml`]: urlset(2),
      }),
    );
    expect(partial).toEqual({
      sitemap_urls: null,
      sitemap_page_urls: 2,
      sitemap_landing_urls: null,
      sitemap_tutor_urls: null,
    });

    const down = await checkSitemaps(SITE, fakeFetch({}));
    expect(Object.values(down).every((value) => value === null)).toBe(true);
  });
});
