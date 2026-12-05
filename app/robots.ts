import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/routes";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private areas and search results are never indexed (plan: SEO strategy).
      disallow: ["/dashboard", "/admin", "/api", "/search"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
