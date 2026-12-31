import type { NextConfig } from "next";

// Tutor photos are served from Neon Object Storage (the public tutor-photos
// bucket); allow that host for next/image. See lib/storage-env.ts.
const photoHost = (() => {
  try {
    return new URL(process.env.STORAGE_PUBLIC_URL || process.env.AWS_ENDPOINT_URL_S3 || "")
      .hostname;
  } catch {
    return null;
  }
})();

// Sent on every response. No CSP yet: Turnstile, MapLibre and Neon Object Storage
// would each need allow-listing; add one once those hosts are settled.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

// Listing filters (lib/filters.ts) only reorder or narrow a page that already
// exists at its clean URL, so filtered URLs must stay out of Google. The header
// covers the case where the <meta> from FilteredListing streams into <body>.
const FILTER_QUERY_KEYS = ["level", "medium", "type", "sort", "online"];
const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  // The five edit profile pages became three; old bookmarks and emails still work.
  async redirects() {
    return [
      ["basics", "about"],
      ["photo", "about"],
      ["faqs", "about#questions"],
      ["subjects", "classes"],
    ].map(([from, to]) => ({
      source: `/dashboard/profile/${from}`,
      destination: `/dashboard/profile/${to}`,
      permanent: false,
    }));
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      ...FILTER_QUERY_KEYS.map((key) => ({
        source: "/:path*",
        has: [{ type: "query" as const, key }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      })),
      // Map shapes and the MapLibre worker are not content-hashed, so cache for
      // a day and revalidate in the background rather than forever.
      {
        source: "/:dir(geo|vendor)/:file*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
  experimental: {
    // Verification documents (up to 4 MB) are uploaded through a Server Action.
    // Vercel caps request bodies at 4.5 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  images: {
    remotePatterns: photoHost
      ? [{ protocol: "https", hostname: photoHost, pathname: "/tutor-photos/**" }]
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
