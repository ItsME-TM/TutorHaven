import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/routes";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private areas and search results are never indexed (plan: SEO strategy).
      // The per-tutor form pages are noindex and linked with rel="nofollow";
      // blocking them keeps crawl budget for profiles and landing pages.
      disallow: [
        "/dashboard",
        "/admin",
        "/api",
        "/search",
        "/login",
        "/auth",
        "/tutor/*/message",
        "/tutor/*/review",
        "/tutor/*/report",
        "/tutor/*/qr",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
