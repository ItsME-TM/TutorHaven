// Checks the live site for the daily SEO progress log and prints one line of
// JSON for public.record_seo_progress(). Used by .github/workflows/seo-progress.yml.
// It never fails: anything it cannot measure is printed as null, so the day's
// row is still saved.
//
// Usage: node scripts/seo-site-check.mjs https://your-site.example
import { pathToFileURL } from "node:url";

const TIMEOUT_MS = 20_000;

/** Every <loc> value in a sitemap or sitemap index. */
export function sitemapLocs(xml) {
  return Array.from(xml.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g), (match) => match[1]);
}

/** "pages" from ".../sitemaps/sitemap/pages.xml", or null for other names. */
export function childSitemapId(url) {
  const match = /\/([a-z0-9-]+)\.xml$/.exec(new URL(url).pathname);
  return match ? match[1] : null;
}

/** True when robots.txt has a Sitemap: line. */
export function robotsListsSitemap(text) {
  return /^\s*sitemap\s*:\s*\S+/im.test(text);
}

/**
 * Counts the URLs in the sitemap index and each child sitemap. A child that
 * cannot be read makes its own count and the total null.
 */
export async function checkSitemaps(siteUrl, fetchText) {
  const result = {
    sitemap_urls: null,
    sitemap_page_urls: null,
    sitemap_landing_urls: null,
    sitemap_tutor_urls: null,
  };
  const index = await fetchText(new URL("/sitemap.xml", siteUrl));
  if (index === null) {
    return result;
  }
  const children = sitemapLocs(index);
  let total = 0;
  for (const child of children) {
    const xml = await fetchText(child);
    const count = xml === null ? null : sitemapLocs(xml).length;
    const id = childSitemapId(child);
    if (id === "pages") result.sitemap_page_urls = count;
    if (id === "landing") result.sitemap_landing_urls = count;
    if (id === "tutors") result.sitemap_tutor_urls = count;
    if (count === null) {
      total = null;
    } else if (total !== null) {
      total += count;
    }
  }
  result.sitemap_urls = total;
  return result;
}

async function fetchWithTimeout(url) {
  return fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "User-Agent": "seo-progress-log" },
  });
}

/** Body text of a 200 response, or null. */
async function fetchText(url) {
  try {
    const response = await fetchWithTimeout(url);
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  }
}

export async function checkSite(siteUrl, fetchTextImpl = fetchText) {
  const result = { homepage_status: null, homepage_ms: null, robots_lists_sitemap: null };
  try {
    const started = performance.now();
    const response = await fetchWithTimeout(siteUrl);
    await response.arrayBuffer();
    result.homepage_status = response.status;
    result.homepage_ms = Math.round(performance.now() - started);
  } catch {
    // Site unreachable: leave the homepage numbers null.
  }
  const robots = await fetchTextImpl(new URL("/robots.txt", siteUrl));
  result.robots_lists_sitemap = robots === null ? null : robotsListsSitemap(robots);
  return { ...result, ...(await checkSitemaps(siteUrl, fetchTextImpl)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const siteUrl = process.argv[2];
  if (!siteUrl) {
    console.error("Usage: node scripts/seo-site-check.mjs https://your-site.example");
    process.exit(1);
  }
  console.log(JSON.stringify(await checkSite(siteUrl)));
}
