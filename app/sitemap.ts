import type { MetadataRoute } from "next";
import {
  countLiveTutorsByDistrict,
  countLiveTutorsBySubject,
  countOnlineTutorsBySubject,
  getSubjectTownLevelTriples,
  getSubjectTownPairs,
  getTutorSitemapEntries,
} from "@/lib/data";
import {
  absoluteUrl,
  districtPath,
  ONLINE_PATH,
  SUBJECTS_PATH,
  TOWNS_PATH,
  onlineSubjectPath,
  subjectPath,
  subjectTownLevelPath,
  subjectTownPath,
  townPath,
  tutorPath,
} from "@/lib/routes";

// Same rule as the level page: only level pages with 3+ tutors are indexable.
const MIN_TUTORS_FOR_LEVEL_PAGE = 3;
const STATIC_PATHS = [
  "/",
  "/join",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/map",
  ONLINE_PATH,
  SUBJECTS_PATH,
  TOWNS_PATH,
];

/**
 * Every indexable public URL. Pages with no live tutors are never listed (they 404).
 * One file is fine for now; split with generateSitemaps when it passes ~10,000 URLs.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [tutors, subjectCounts, districtCounts, onlineCounts, pairs, triples] = await Promise.all([
    getTutorSitemapEntries(),
    countLiveTutorsBySubject(),
    countLiveTutorsByDistrict(),
    countOnlineTutorsBySubject(),
    getSubjectTownPairs(),
    getSubjectTownLevelTriples(),
  ]);

  const paths: string[] = [
    ...STATIC_PATHS,
    ...subjectCounts.map((item) => subjectPath(item.slug)),
    ...pairs.map((pair) => subjectTownPath(pair.subject, pair.town)),
    ...triples
      .filter((triple) => triple.count >= MIN_TUTORS_FOR_LEVEL_PAGE)
      .map((triple) => subjectTownLevelPath(triple.subject, triple.town, triple.level)),
    ...Array.from(new Set(pairs.map((pair) => pair.town)), (town) => townPath(town)),
    ...districtCounts.map((item) => districtPath(item.slug)),
    ...onlineCounts.map((item) => onlineSubjectPath(item.slug)),
  ];

  return [
    ...paths.map((path) => ({ url: absoluteUrl(path) })),
    ...tutors.map((tutor) => ({
      url: absoluteUrl(tutorPath(tutor.slug)),
      lastModified: tutor.updatedAt,
    })),
  ];
}
