import { formatList } from "@/lib/format";
import { SLUG_MAX, suggestSlug } from "@/lib/slug";

/**
 * Fills in what the one-page setup does not ask for, so a new tutor can start
 * with only the basics. Both can be changed later on the edit profile pages.
 */

const HEADLINE_MAX = 120;

/** "A/L and O/L Physics classes in Jaffna and online". Falls back to shorter forms that fit. */
export function suggestHeadline(input: {
  subject: string;
  levels: string[];
  town: string | null;
  online: boolean;
}): string {
  const place = [input.town && `in ${input.town}`, input.online && "online"]
    .filter(Boolean)
    .join(" and ");
  const ending = `${input.subject} classes ${place}`.trim();
  const full = `${formatList(input.levels)} ${ending}`.trim();
  return full.length <= HEADLINE_MAX ? full : ending.slice(0, HEADLINE_MAX);
}

/** Profile links to try in order: "nimal-perera-physics-jaffna", then "-2", "-3"… */
export function slugCandidates(
  name: string,
  subjectSlug: string,
  townSlug: string | null,
  count: number,
): string[] {
  const base = suggestSlug(name, subjectSlug, townSlug ?? "online");
  return Array.from({ length: count }, (_, index) => {
    if (index === 0) return base;
    const suffix = `-${index + 1}`;
    return `${base.slice(0, SLUG_MAX - suffix.length).replace(/-+$/, "")}${suffix}`;
  });
}
