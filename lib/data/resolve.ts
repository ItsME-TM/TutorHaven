import type { Taxonomy } from "./source";
import type { Tutor, TutorFilter, TutorRecord } from "./types";

// Pure helpers (no I/O) so they can be unit tested.

/** Turns a stored tutor record into a render-ready tutor, hiding private location data. */
export function resolveTutor(record: TutorRecord, taxonomy: Taxonomy): Tutor {
  const { status: _status, subjects, locations, ...rest } = record;

  const resolvedSubjects = subjects.flatMap((item) => {
    const subject = taxonomy.subjects.find((entry) => entry.id === item.subjectId);
    const level = taxonomy.levels.find((entry) => entry.id === item.levelId);
    if (!subject || !level) {
      return [];
    }
    return [{ subject, level }];
  });

  const resolvedLocations = locations.flatMap((item) => {
    const town = taxonomy.towns.find((entry) => entry.id === item.townId);
    const district = town && taxonomy.districts.find((entry) => entry.id === town.districtId);
    if (!town || !district) {
      return [];
    }
    return [
      {
        town,
        district,
        venueName: item.venueName,
        // Privacy rule: the address only leaves the data layer when the tutor opted in.
        addressLine: item.showExactLocation ? item.addressLine : null,
        isHomeVisit: item.isHomeVisit,
        venue:
          item.showExactLocation && item.venueLat !== null && item.venueLng !== null
            ? { lat: item.venueLat, lng: item.venueLng }
            : null,
      },
    ];
  });

  return { ...rest, subjects: resolvedSubjects, locations: resolvedLocations };
}

export function matchesFilter(tutor: Tutor, filter: TutorFilter): boolean {
  const subjectMatches = tutor.subjects.some((item) => {
    const subjectOk = filter.subjectId === undefined || item.subject.id === filter.subjectId;
    const levelOk = filter.levelId === undefined || item.level.id === filter.levelId;
    return subjectOk && levelOk;
  });
  if (!subjectMatches) {
    return false;
  }

  if (filter.townId === undefined && filter.districtId === undefined) {
    return true;
  }
  return tutor.locations.some((item) => {
    const townOk = filter.townId === undefined || item.town.id === filter.townId;
    const districtOk = filter.districtId === undefined || item.district.id === filter.districtId;
    return townOk && districtOk;
  });
}

/** Listing order from the plan: profile completeness first, then newest. */
export function compareForListing(first: Tutor, second: Tutor): number {
  if (first.completeness !== second.completeness) {
    return second.completeness - first.completeness;
  }
  return (second.publishedAt ?? "").localeCompare(first.publishedAt ?? "");
}

// Words people add to searches that say nothing about which tutor they want.
const SEARCH_STOP_WORDS = new Set([
  "tuition",
  "tuitions",
  "class",
  "classes",
  "tutor",
  "tutors",
  "teacher",
  "teachers",
  "lesson",
  "lessons",
  "in",
  "for",
  "near",
  "me",
  "at",
  "and",
]);

export function searchTokens(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[\s,]+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 0 && !SEARCH_STOP_WORDS.has(word));
}

/** True when every search word appears somewhere in the tutor's public text. */
export function matchesSearch(tutor: Tutor, tokens: string[]): boolean {
  if (tokens.length === 0) {
    return false;
  }

  const parts = [tutor.displayName, tutor.headline, tutor.bio];
  for (const item of tutor.subjects) {
    parts.push(item.subject.slug, item.subject.nameEn, item.subject.nameSi, item.subject.nameTa);
    parts.push(item.level.slug, item.level.nameEn);
  }
  for (const item of tutor.locations) {
    parts.push(item.town.slug, item.town.nameEn, item.town.nameSi, item.town.nameTa);
    parts.push(item.district.nameEn);
  }
  if (tutor.classTypes.includes("online")) {
    parts.push("online");
  }
  const haystack = parts.join(" ").toLowerCase();

  return tokens.every((token) => haystack.includes(token));
}
