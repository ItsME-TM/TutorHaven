import { MEDIUMS, type Medium } from "@/lib/data/types";

/** URL slugs for teaching-medium pages, e.g. /medium/english. */
export const MEDIUM_SLUGS: Record<Medium, string> = {
  si: "sinhala",
  ta: "tamil",
  en: "english",
};

export function mediumFromSlug(slug: string): Medium | null {
  return MEDIUMS.find((medium) => MEDIUM_SLUGS[medium] === slug) ?? null;
}
