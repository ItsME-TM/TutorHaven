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
import { tutorsNear } from "./nearby";
import { MEDIUM_SLUGS } from "@/lib/mediums";
import { buildSearchIdeas } from "@/lib/search-ideas";
import { loadTaxonomy, loadTutorRecords, type Taxonomy } from "./source";
import { fetchLiveTutorRecords, fetchTaxonomy } from "./db-source";
import { isDatabaseConfigured } from "@/lib/db/env";
import type {
  CountBySlug,
  District,
  Medium,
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

/** The database when configured, otherwise the local CSV files. */
async function taxonomy(): Promise<Taxonomy> {
  return isDatabaseConfigured ? fetchTaxonomy() : loadTaxonomy();
}

// ---------- Taxonomy ----------

export async function getDistricts(): Promise<District[]> {
  cacheTag(TAG_TAXONOMY);
  return (await taxonomy()).districts;
}

export async function getTowns(): Promise<Town[]> {
  cacheTag(TAG_TAXONOMY);
  return (await taxonomy()).towns;
}

export async function getSubjects(): Promise<Subject[]> {
  cacheTag(TAG_TAXONOMY);
  return (await taxonomy()).subjects;
}

export async function getLevels(): Promise<Level[]> {
  cacheTag(TAG_TAXONOMY);
  return (await taxonomy()).levels;
}

export async function getDistrictBySlug(slug: string): Promise<District | null> {
  cacheTag(TAG_TAXONOMY);
  return (await taxonomy()).districts.find((district) => district.slug === slug) ?? null;
}

export async function getTownBySlug(slug: string): Promise<Town | null> {
  cacheTag(TAG_TAXONOMY);
  return (await taxonomy()).towns.find((town) => town.slug === slug) ?? null;
}

export async function getLevelBySlug(slug: string): Promise<Level | null> {
  cacheTag(TAG_TAXONOMY);
  return (await taxonomy()).levels.find((level) => level.slug === slug) ?? null;
}

export async function getSubjectBySlug(slug: string): Promise<Subject | null> {
  cacheTag(TAG_TAXONOMY);
  return (await taxonomy()).subjects.find((subject) => subject.slug === slug) ?? null;
}

// ---------- Tutors (live only) ----------

type LiveTutorIndex = { list: readonly Tutor[]; bySlug: Map<string, Tutor> };

// Local sample data never changes while running, so resolve it once per process.
// With a database every exported function below is cached with "use cache" and
// tagged, and the index is rebuilt whenever the "tutors" tag is revalidated.
let localTutorIndex: LiveTutorIndex | null = null;

function buildIndex(list: Tutor[]): LiveTutorIndex {
  return { list, bySlug: new Map(list.map((tutor) => [tutor.slug, tutor])) };
}

async function loadLiveTutorIndex(): Promise<LiveTutorIndex> {
  if (isDatabaseConfigured) {
    return buildIndex(await listAllLiveTutors());
  }
  if (localTutorIndex) {
    return localTutorIndex;
  }
  const local = loadTaxonomy();
  localTutorIndex = buildIndex(
    loadTutorRecords()
      .filter((record) => record.status === "live")
      .map((record) => resolveTutor(record, local)),
  );
  return localTutorIndex;
}

/** Every live tutor, resolved. Cached as one entry shared by the functions below. */
export async function listAllLiveTutors(): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  if (!isDatabaseConfigured) {
    return [...(await loadLiveTutorIndex()).list];
  }
  const [records, tax] = await Promise.all([fetchLiveTutorRecords(), fetchTaxonomy()]);
  return records.map((record) => resolveTutor(record, tax));
}

/** Shared list: never sort or mutate it in place (copy first). */
async function loadLiveTutors(): Promise<readonly Tutor[]> {
  return (await loadLiveTutorIndex()).list;
}

export async function getLiveTutorBySlug(slug: string): Promise<Tutor | null> {
  cacheTag(TAG_TUTORS, `tutor:${slug}`);
  return (await loadLiveTutorIndex()).bySlug.get(slug) ?? null;
}

export async function getLiveTutorSlugs(): Promise<string[]> {
  cacheTag(TAG_TUTORS);
  return (await loadLiveTutors()).map((tutor) => tutor.slug);
}

export async function listLiveTutors(filter: TutorFilter = {}): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  return (await loadLiveTutors())
    .filter((tutor) => matchesFilter(tutor, filter))
    .sort(compareForListing);
}

export async function getNewestTutors(limit: number): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  return [...(await loadLiveTutors())]
    .sort((first, second) => (second.publishedAt ?? "").localeCompare(first.publishedAt ?? ""))
    .slice(0, limit);
}

/**
 * Other live tutors for the tutor's main subject: the same district first,
 * then the closest towns elsewhere (within RELATED_RADIUS_KM), so tutors in
 * small districts still get related links.
 */
const RELATED_RADIUS_KM = 40;

export async function getRelatedTutors(slug: string, limit: number): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  const tutors = await loadLiveTutors();
  const tutor = (await loadLiveTutorIndex()).bySlug.get(slug);
  const mainSubject = tutor?.subjects[0]?.subject;
  const mainLocation = tutor?.locations[0];
  if (!tutor || !mainSubject || !mainLocation) {
    return [];
  }

  const sameSubject = tutors.filter(
    (entry) => entry.slug !== slug && matchesFilter(entry, { subjectId: mainSubject.id }),
  );
  const sameDistrict = sameSubject
    .filter((entry) => matchesFilter(entry, { districtId: mainLocation.district.id }))
    .sort(compareForListing)
    .slice(0, limit);
  if (sameDistrict.length >= limit) {
    return sameDistrict;
  }
  const nearby = tutorsNear(sameSubject, mainLocation.town, {
    radiusKm: RELATED_RADIUS_KM,
    limit: limit - sameDistrict.length,
    excludeIds: new Set(sameDistrict.map((entry) => entry.id)),
  });
  return [...sameDistrict, ...nearby.map((entry) => entry.tutor)];
}

/**
 * Live tutors near a town who are not already on the page, closest first.
 * Pages with few tutors show these so a parent still has choices.
 */
export async function listTutorsNearTown(
  townSlug: string,
  options: { subjectId?: number; levelId?: number; radiusKm: number; limit: number },
): Promise<{ tutor: Tutor; distanceKm: number }[]> {
  cacheTag(TAG_TUTORS);
  const town = (await taxonomy()).towns.find((entry) => entry.slug === townSlug);
  if (!town) {
    return [];
  }
  const tutors = await loadLiveTutors();
  const inTown = tutors.filter((tutor) => tutor.locations.some((item) => item.town.id === town.id));
  const candidates = tutors.filter((tutor) =>
    matchesFilter(tutor, { subjectId: options.subjectId, levelId: options.levelId }),
  );
  return tutorsNear(candidates, town, {
    radiusKm: options.radiusKm,
    limit: options.limit,
    excludeIds: new Set(inTown.map((tutor) => tutor.id)),
  });
}

export async function searchLiveTutors(query: string): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  const tokens = searchTokens(query);
  return (await loadLiveTutors())
    .filter((tutor) => matchesSearch(tutor, tokens))
    .sort(compareForListing);
}

/** Suggestions for the search box (subjects, towns and pairs that have tutors). */
export async function getSearchIdeas(): Promise<string[]> {
  cacheTag(TAG_TUTORS);
  return buildSearchIdeas(await loadLiveTutors());
}

// ---------- Counts for landing pages, home page and sitemap ----------

export async function countLiveTutorsByDistrict(): Promise<CountBySlug[]> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of await loadLiveTutors()) {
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
  for (const tutor of await loadLiveTutors()) {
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
  for (const tutor of await loadLiveTutors()) {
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
  for (const tutor of await loadLiveTutors()) {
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
  for (const tutor of await loadLiveTutors()) {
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

/** Live tutors per grade / exam level, for exam hub pages. */
export async function countLiveTutorsByLevel(): Promise<CountBySlug[]> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of await loadLiveTutors()) {
    for (const slug of new Set(tutor.subjects.map((item) => item.level.slug))) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([slug, count]) => ({ slug, count }));
}

/** Distinct (level, town) pairs with their live tutor count, for /exams/[level]/[town]. */
export async function getLevelTownCounts(): Promise<
  { level: string; town: string; count: number }[]
> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of await loadLiveTutors()) {
    const keys = new Set<string>();
    for (const subjectItem of tutor.subjects) {
      for (const locationItem of tutor.locations) {
        keys.add(`${subjectItem.level.slug}|${locationItem.town.slug}`);
      }
    }
    for (const key of keys) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([key, count]) => {
    const [level, town] = key.split("|");
    return { level, town, count };
  });
}

/** Live tutors teaching in a medium, optionally for one subject. */
export async function listTutorsByMedium(medium: Medium, subjectId?: number): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  return (await loadLiveTutors())
    .filter((tutor) => tutor.mediums.includes(medium))
    .filter((tutor) => subjectId === undefined || matchesFilter(tutor, { subjectId }))
    .sort(compareForListing);
}

/** (medium slug, subject slug) pairs with their live tutor count, for /medium pages. */
export async function getMediumSubjectCounts(): Promise<
  { medium: string; subject: string; count: number }[]
> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of await loadLiveTutors()) {
    for (const medium of tutor.mediums) {
      for (const subject of new Set(tutor.subjects.map((item) => item.subject.slug))) {
        const key = `${MEDIUM_SLUGS[medium]}|${subject}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }
  return Array.from(counts, ([key, count]) => {
    const [medium, subject] = key.split("|");
    return { medium, subject, count };
  });
}

// ---------- Online ----------

/** Live tutors who teach online, optionally for one subject. */
export async function listOnlineTutors(subjectId?: number): Promise<Tutor[]> {
  cacheTag(TAG_TUTORS);
  return (await loadLiveTutors())
    .filter((tutor) => tutor.classTypes.includes("online"))
    .filter((tutor) => subjectId === undefined || matchesFilter(tutor, { subjectId }))
    .sort(compareForListing);
}

export async function countOnlineTutorsBySubject(): Promise<CountBySlug[]> {
  cacheTag(TAG_TUTORS);
  const counts = new Map<string, number>();
  for (const tutor of await loadLiveTutors()) {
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
  return buildMapPoints(await loadLiveTutors());
}

export async function getTutorSitemapEntries(): Promise<
  { slug: string; updatedAt: string; photoUrl: string | null }[]
> {
  cacheTag(TAG_TUTORS);
  return (await loadLiveTutors()).map((tutor) => ({
    slug: tutor.slug,
    updatedAt: tutor.updatedAt,
    photoUrl: tutor.photoUrl,
  }));
}
