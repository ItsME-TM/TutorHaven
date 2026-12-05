import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Off on purpose: public pages await params before any <Suspense>, so the first
  // visit to an unknown URL renders fully and can send a real 404 status (SEO:
  // empty landing pages must 404, not 200 + noindex). Like ISR "blocking" fallback.
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
