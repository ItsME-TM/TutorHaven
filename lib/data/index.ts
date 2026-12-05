"use cache";

import { cacheTag } from "next/cache";
import {
  compareForListing,
  matchesFilter,
  matchesSearch,
  resolveTutor,
  searchTokens,
} from "./resolve";
import { buildMapPoints } from "./map-points";
import { loadTaxonomy, loadTutorRecords } from "./source";
import type {
  CountBySlug,
  District,
  Level,
  MapPoint,
  Subject,
  Town,
  Tutor,
  TutorFilter,
} from "./types";

/**
 * The only module pages import data from. Every function is cached ("use cache"
 * at the top of this file) and tagged, so a tutor save or admin approval can
 * call revalidateTag("tutors") / revalidateTag(`tutor:${slug}`) later.
 */

const TAG_TAXONOMY = "taxonomy";
const TAG_TUTORS = "tutors";

// ---------- Taxonomy ----------

export async function getDistricts(): Promise<District[]> {
  cacheTag(TAG_TAXONOMY);
  return loadTaxonomy().districts;
}

export async function getTowns(): Promise<Town[]> {
  cacheTag(TAG_TAXONOMY);
  return loadTaxonomy().towns;
}

export async function getSubjects(): Promise<Subject[]> {
  cacheTag(TAG_TAXONOMY);
  return loadTaxonomy().subjects;
}

export async function getLevels(): Promise<Level[]> {
  cacheTag(TAG_TAXONOMY);
  return loadTaxonomy().levels;
}

export async function getDistrictBySlug(slug: string): Promise<District | null> {
  cacheTag(TAG_TAXONOMY);
  return loadTaxonomy().districts.find((district) => district.slug === slug) ?? null;
}

export async function getTownBySlug(slug: string): Promise<Town | null> {
  cacheTag(TAG_TAXONOMY);
  return loadTaxonomy().towns.find((town) => town.slug === slug) ?? null;
}

export async function getLevelBySlug(slug: string): Promise<Level | null> {
  cacheTag(TAG_TAXONOMY);
  return loadTaxonomy().levels.find((level) => level.slug === slug) ?? null;
}

export async function getSubjectBySlug(slug: string): Promise<Subject | null> {
  cacheTag(TAG_TAXONOMY);
  return loadTaxonomy().subjects.find((subject) => subject.slug === slug) ?? null;
}

// ---------- Tutors (live only) ----------

type LiveTutorIndex = { list: readonly Tutor[]; bySlug: Map<string, Tutor> };

// Resolving every record is the expensive part, so do it once per server process.
// The local seed never changes while running; the Supabase version will rely on
// "use cache" + revalidateTag instead and drop this memo.
let liveTutorIndex: LiveTutorIndex | null = null;

function loadLiveTutorIndex(): LiveTutorIndex {
  if (liveTutorIndex) {
    return liveTutorIndex;
  }
  const taxonomy = loadTaxonomy();
  const list = loadTutorRecords()
    .filter((record) => record.status === "live")
    .map((record) => resolveTutor(record, taxonomy));
  liveTutorIndex = { list, bySlug: new Map(list.map((tutor) => [tutor.slug, tutor])) };
  return liveTutorIndex;
}

/** Shared list: never sort or mutate it in place (copy first). */
function loadLiveTutors(): readonly Tutor[] {
  return loadLiveTutorIndex().list;
}

export async function getLiveTutorBySlug(slug: string): Promise<Tutor | null> {
  cacheTag(TAG_TUTORS, `tutor:${slug}`);
  return loadLiveTutorIndex().bySlug.get(slug) ?? null;
}

export async function getLiveTutorSlugs(): Promise<string[]> {
  cacheTag(TAG_TUTORS);
  return loadLiveTutors().map((tutor) => tutor.slug);
}

export async function listLiveTutors(filter: TutorFilter = {}): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  return loadLiveTutors()
    .filter((tutor) => matchesFilter(tutor, filter))
    .sort(compareForListing);
}

export async function getNewestTutors(limit: number): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  return [...loadLiveTutors()]
    .sort((first, second) => (second.publishedAt ?? "").localeCompare(first.publishedAt ?? ""))
    .slice(0, limit);
}

/** Other live tutors teaching the tutor's main subject in the same district. */
export async function getRelatedTutors(slug: string, limit: number): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  const tutors = loadLiveTutors();
  const tutor = loadLiveTutorIndex().bySlug.get(slug);
  const mainSubject = tutor?.subjects[0]?.subject;
  const mainDistrict = tutor?.locations[0]?.district;
  if (!tutor || !mainSubject || !mainDistrict) {
    return [];
  }

  return tutors
    .filter((entry) => entry.slug !== slug)
    .filter((entry) =>
      matchesFilter(entry, { subjectId: mainSubject.id, districtId: mainDistrict.id }),
    )
    .sort(compareForListing)
    .slice(0, limit);
}

export async function searchLiveTutors(query: string): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  const tokens = searchTokens(query);
  return loadLiveTutors()
    .filter((tutor) => matchesSearch(tutor, tokens))
    .sort(compareForListing);
}

// ---------- Counts for landing pages, home page and sitemap ----------

export async function countLiveTutorsByDistrict(): Promise<CountBySlug[]> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of loadLiveTutors()) {
    const districtSlugs = new Set(tutor.locations.map((item) => item.district.slug));
    for (const slug of districtSlugs) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([slug, count]) => ({ slug, count }));
}

export async function countLiveTutorsByTown(): Promise<CountBySlug[]> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of loadLiveTutors()) {
    const townSlugs = new Set(tutor.locations.map((item) => item.town.slug));
    for (const slug of townSlugs) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([slug, count]) => ({ slug, count }));
}

export async function countLiveTutorsBySubject(): Promise<CountBySlug[]> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of loadLiveTutors()) {
    const subjectSlugs = new Set(tutor.subjects.map((item) => item.subject.slug));
    for (const slug of subjectSlugs) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([slug, count]) => ({ slug, count }));
}

/** Distinct (subject, town) pairs with at least one live tutor: the `landing_pages` view. */
export async function getSubjectTownPairs(): Promise<{ subject: string; town: string }[]> {
  cacheTag(TAG_TUTORS);
  const pairs = new Set<string>();
  for (const tutor of loadLiveTutors()) {
    for (const subjectItem of tutor.subjects) {
      for (const locationItem of tutor.locations) {
        pairs.add(`${subjectItem.subject.slug}|${locationItem.town.slug}`);
      }
    }
  }
  return Array.from(pairs, (pair) => {
    const [subject, town] = pair.split("|");
    return { subject, town };
  });
}

/** Distinct (subject, town, level) triples with live tutors, for level landing pages. */
export async function getSubjectTownLevelTriples(): Promise<
  { subject: string; town: string; level: string; count: number }[]
> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of loadLiveTutors()) {
    const keys = new Set<string>();
    for (const subjectItem of tutor.subjects) {
      for (const locationItem of tutor.locations) {
        keys.add(`${subjectItem.subject.slug}|${locationItem.town.slug}|${subjectItem.level.slug}`);
      }
    }
    for (const key of keys) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([key, count]) => {
    const [subject, town, level] = key.split("|");
    return { subject, town, level, count };
  });
}

// ---------- Online ----------

/** Live tutors who teach online, optionally for one subject. */
export async function listOnlineTutors(subjectId?: number): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  return loadLiveTutors()
    .filter((tutor) => tutor.classTypes.includes("online"))
    .filter((tutor) => subjectId === undefined || matchesFilter(tutor, { subjectId }))
    .sort(compareForListing);
}

export async function countOnlineTutorsBySubject(): Promise<CountBySlug[]> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of loadLiveTutors()) {
    if (!tutor.classTypes.includes("online")) {
      continue;
    }
    for (const slug of new Set(tutor.subjects.map((item) => item.subject.slug))) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([slug, count]) => ({ slug, count }));
}

// ---------- Map and sitemap ----------

export async function getMapPoints(): Promise<MapPoint[]> {
  cacheTag(TAG_TUTORS);
  return buildMapPoints(loadLiveTutors());
}

export async function getTutorSitemapEntries(): Promise<{ slug: string; updatedAt: string }[]> {
  cacheTag(TAG_TUTORS);
  return loadLiveTutors().map((tutor) => ({ slug: tutor.slug, updatedAt: tutor.updatedAt }));
}
