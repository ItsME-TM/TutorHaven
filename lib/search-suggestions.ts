import type { Level, Subject, Town } from "@/lib/data/types";

/** Something with an English slug/name and Sinhala/Tamil names (subjects, towns, levels). */
type Named = { slug: string; nameEn: string; nameSi: string; nameTa: string };

export type LandingMatch = { subject: Subject | null; town: Town | null; level: Level | null };

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,\-()]+/)
    .filter((word) => word.length > 0);
}

/**
 * An item matches when every word of one of its names appears in the query,
 * e.g. "combined maths" matches Combined Mathematics via its slug "combined-maths".
 * Returns how many words matched (0 = no match), so longer names win.
 */
function matchStrength(item: Named, queryWords: Set<string>): number {
  const candidates = [wordsOf(item.slug), wordsOf(item.nameEn), [item.nameSi], [item.nameTa]];
  let best = 0;
  for (const words of candidates) {
    const usable = words.filter((word) => word.length > 0);
    if (usable.length > 0 && usable.every((word) => queryWords.has(word.toLowerCase()))) {
      best = Math.max(best, usable.length);
    }
  }
  return best;
}

/** The single best match in a list ("combined maths" prefers Combined Mathematics over Mathematics). */
function bestMatch<T extends Named>(items: T[], queryWords: Set<string>): T | null {
  let best: T | null = null;
  let bestStrength = 0;
  for (const item of items) {
    const strength = matchStrength(item, queryWords);
    if (strength > bestStrength) {
      best = item;
      bestStrength = strength;
    }
  }
  return best;
}

/** Reads a search query and picks out the subject, town and grade it mentions, if any. */
export function matchLandingTerms(
  query: string,
  taxonomy: { subjects: Subject[]; towns: Town[]; levels: Level[] },
): LandingMatch {
  const queryWords = new Set(wordsOf(query));
  return {
    subject: bestMatch(taxonomy.subjects, queryWords),
    town: bestMatch(taxonomy.towns, queryWords),
    level: bestMatch(taxonomy.levels, queryWords),
  };
}
