import type { NextConfig } from "next";

// Tutor photos are served from Supabase Storage; allow that host for next/image.
const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: {
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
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
