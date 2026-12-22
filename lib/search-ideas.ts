import type { Tutor } from "@/lib/data/types";

/** Keeps the suggestion list small enough to send with every page that has a search box. */
export const MAX_SEARCH_IDEAS = 150;

/**
 * Suggestions for the search box: subjects, then towns, then "Physics in Jaffna".
 * Only built from live tutors, so every suggestion finds someone. Within each
 * group the ones with the most tutors come first.
 */
export function buildSearchIdeas(tutors: readonly Tutor[]): string[] {
  const subjects = new Map<string, number>();
  const towns = new Map<string, number>();
  const pairs = new Map<string, number>();
  const add = (counts: Map<string, number>, key: string) =>
    counts.set(key, (counts.get(key) ?? 0) + 1);

  for (const tutor of tutors) {
    const subjectNames = new Set(tutor.subjects.map((item) => item.subject.nameEn));
    const townNames = new Set(tutor.locations.map((item) => item.town.nameEn));
    for (const subject of subjectNames) {
      add(subjects, subject);
      for (const town of townNames) {
        add(pairs, `${subject} in ${town}`);
      }
    }
    for (const town of townNames) {
      add(towns, town);
    }
  }

  const mostTutorsFirst = (counts: Map<string, number>) =>
    Array.from(counts)
      .sort(
        ([firstName, firstCount], [secondName, secondCount]) =>
          secondCount - firstCount || firstName.localeCompare(secondName),
      )
      .map(([name]) => name);

  return [...mostTutorsFirst(subjects), ...mostTutorsFirst(towns), ...mostTutorsFirst(pairs)].slice(
    0,
    MAX_SEARCH_IDEAS,
  );
}
