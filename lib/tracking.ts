/** Pure helpers for /api/track (unit tested). */
export const TRACK_TYPES = ["view", "call", "whatsapp"] as const;
export type TrackType = (typeof TRACK_TYPES)[number];

export const TRACK_PAGES = ["profile", "listing"] as const;
export type TrackPage = (typeof TRACK_PAGES)[number];

const BOT_PATTERN =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|headless|lighthouse|pingdom|curl|wget|python|go-http/i;

export function isBot(userAgent: string | null): boolean {
  return !userAgent || BOT_PATTERN.test(userAgent);
}

export function parseTrackParams(
  params: URLSearchParams,
): { slug: string; type: TrackType; page: TrackPage } | null {
  const slug = params.get("t") ?? "";
  const type = params.get("e") as TrackType;
  const page = (params.get("p") ?? "profile") as TrackPage;
  if (
    !/^[a-z0-9-]{3,80}$/.test(slug) ||
    !TRACK_TYPES.includes(type) ||
    !TRACK_PAGES.includes(page)
  ) {
    return null;
  }
  return { slug, type, page };
}

/** URL for <a ping> and the view pixel. Works with no client JavaScript. */
export function trackUrl(slug: string, type: TrackType, page: TrackPage = "profile"): string {
  return `/api/track?t=${encodeURIComponent(slug)}&e=${type}&p=${page}`;
}
