import {
  CLASS_TYPES,
  type ClassType,
  type Level,
  type Medium,
  MEDIUMS,
  type Tutor,
} from "@/lib/data/types";

/**
 * Listing filters read from the query string (?level=al&medium=si&type=group&sort=fee).
 * Filtered URLs keep the clean page as canonical, so they never compete in Google.
 */
export const SORT_OPTIONS = ["best", "newest", "fee"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const SORT_LABELS: Record<SortOption, string> = {
  best: "Best match",
  newest: "Newest",
  fee: "Lowest fee",
};

export type ListingFilters = {
  levelSlug: string | null;
  medium: Medium | null;
  classType: ClassType | null;
  sort: SortOption;
};

export const NO_FILTERS: ListingFilters = {
  levelSlug: null,
  medium: null,
  classType: null,
  sort: "best",
};

type QueryValue = string | string[] | undefined;

function firstValue(value: QueryValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Anything unknown is ignored, so a hand-edited URL can never break the page. */
export function parseListingFilters(
  query: Record<string, QueryValue>,
  levels: Level[],
): ListingFilters {
  const levelSlug = firstValue(query.level);
  const medium = firstValue(query.medium);
  const classType = firstValue(query.type);
  const sort = firstValue(query.sort);
  // Older links used ?online=1 before the class-type filter existed.
  const legacyOnline = firstValue(query.online) === "1";

  return {
    levelSlug: levels.some((level) => level.slug === levelSlug) ? (levelSlug ?? null) : null,
    medium: MEDIUMS.find((value) => value === medium) ?? null,
    classType: CLASS_TYPES.find((value) => value === classType) ?? (legacyOnline ? "online" : null),
    sort: SORT_OPTIONS.find((value) => value === sort) ?? "best",
  };
}

/** True when anything differs from the default view (filters or a non-default sort). */
export function hasActiveFilters(filters: ListingFilters): boolean {
  return (
    filters.levelSlug !== null ||
    filters.medium !== null ||
    filters.classType !== null ||
    filters.sort !== "best"
  );
}

function matchesListingFilters(tutor: Tutor, filters: ListingFilters): boolean {
  if (filters.levelSlug && !tutor.subjects.some((item) => item.level.slug === filters.levelSlug)) {
    return false;
  }
  if (filters.medium && !tutor.mediums.includes(filters.medium)) {
    return false;
  }
  if (filters.classType && !tutor.classTypes.includes(filters.classType)) {
    return false;
  }
  return true;
}

// Tutors without a fee go last when sorting by fee, so "Lowest fee" never starts with blanks.
function lowestFee(tutor: Tutor): number {
  return tutor.feeMinLkr ?? tutor.feeMaxLkr ?? Number.POSITIVE_INFINITY;
}

function sortTutors(tutors: Tutor[], sort: SortOption): Tutor[] {
  if (sort === "newest") {
    return tutors.sort((first, second) =>
      (second.publishedAt ?? "").localeCompare(first.publishedAt ?? ""),
    );
  }
  if (sort === "fee") {
    return tutors.sort((first, second) => lowestFee(first) - lowestFee(second));
  }
  // "best": the data layer already returns tutors in best-match order.
  return tutors;
}

/** Returns a new array; the input list is never changed. */
export function applyListingFilters(tutors: readonly Tutor[], filters: ListingFilters): Tutor[] {
  const matching = tutors.filter((tutor) => matchesListingFilters(tutor, filters));
  return sortTutors(matching, filters.sort);
}
