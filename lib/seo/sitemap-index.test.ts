import { describe, expect, it } from "vitest";
import { sitemapIndexXml } from "./sitemap-index";

describe("sitemapIndexXml", () => {
  it("lists every child sitemap with absolute URLs", () => {
    const xml = sitemapIndexXml();
    expect(xml).toContain("<sitemapindex");
    expect(xml).toContain("<loc>https://example.test/sitemaps/sitemap/tutors.xml</loc>");
    expect(xml.match(/<sitemap>/g)).toHaveLength(3);
  });
});
