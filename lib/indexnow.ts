import "server-only";
import { absoluteUrl } from "@/lib/routes";
import { site } from "@/lib/site";

/**
 * IndexNow (https://www.indexnow.org): tells Bing, Yandex, Seznam and Naver
 * that a URL changed, so new and edited tutor profiles are recrawled within
 * minutes instead of days. Google does not use IndexNow; it reads the sitemap.
 *
 * Optional: set INDEXNOW_KEY (8-128 letters, digits or dashes). The key is
 * served at /indexnow-key.txt so the search engines can verify the host.
 */
export const INDEXNOW_KEY_PATH = "/indexnow-key.txt";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const KEY_PATTERN = /^[a-zA-Z0-9-]{8,128}$/;

export function indexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim() ?? "";
  return KEY_PATTERN.test(key) ? key : null;
}

/** The request body for a batch of site paths (pure, unit tested). */
export function indexNowPayload(key: string, paths: string[]) {
  return {
    host: new URL(site.url).host,
    key,
    keyLocation: absoluteUrl(INDEXNOW_KEY_PATH),
    urlList: Array.from(new Set(paths), (path) => absoluteUrl(path)),
  };
}

/** Pings IndexNow for these paths. Does nothing without a key or on localhost; never throws. */
export async function pingIndexNow(paths: string[]): Promise<void> {
  const key = indexNowKey();
  if (!key || paths.length === 0 || /localhost|127\.0\.0\.1/.test(site.url)) {
    return;
  }
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(indexNowPayload(key, paths)),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok && response.status !== 202) {
      console.error("IndexNow", response.status, await response.text());
    }
  } catch (error) {
    console.error("IndexNow", error);
  }
}
