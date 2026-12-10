import type { MetadataRoute } from "next";
import {
  countLiveTutorsByDistrict,
  countLiveTutorsByLevel,
  countLiveTutorsBySubject,
  countOnlineTutorsBySubject,
  getLevelTownCounts,
  getMediumSubjectCounts,
  getSubjectTownLevelTriples,
  getSubjectTownPairs,
  getTutorSitemapEntries,
} from "@/lib/data";
import { GUIDES } from "@/lib/guides";
import {
  absoluteUrl,
  districtPath,
  examPath,
  examTownPath,
  EXAMS_PATH,
  FEES_PATH,
  guidePath,
  GUIDES_PATH,
  mediumPath,
  mediumSubjectPath,
  ONLINE_PATH,
  onlineSubjectPath,
  subjectPath,
  SUBJECTS_PATH,
  subjectTownLevelPath,
  subjectTownPath,
  townPath,
  TOWNS_PATH,
  tutorPath,
} from "@/lib/routes";
import { SITEMAP_IDS, type SitemapId } from "@/lib/seo/sitemap-index";
import {
  MIN_TUTORS_FOR_EXAM_TOWN_PAGE,
  MIN_TUTORS_FOR_LEVEL_PAGE,
  MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE,
} from "@/lib/seo/thresholds";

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
  EXAMS_PATH,
  FEES_PATH,
  GUIDES_PATH,
];

/**
 * Child sitemaps, listed by the index at /sitemap.xml. Only indexable URLs:
 * pages with no live tutors 404, and pages under a thin-content threshold are
 * noindex, so neither is listed. Split "landing" further with more ids if it
 * passes ~40,000 URLs.
 */
export function generateSitemaps() {
  return SITEMAP_IDS.map((id) => ({ id }));
}

export default async function sitemap(props: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const id = (await props.id) as SitemapId;
  if (id === "tutors") {
    return tutorEntries();
  }
  if (id === "landing") {
    return landingEntries();
  }
  return [
    ...STATIC_PATHS.map((path) => ({ url: absoluteUrl(path) })),
    ...GUIDES.map((guide) => ({
      url: absoluteUrl(guidePath(guide.slug)),
      lastModified: guide.updated,
    })),
  ];
}

async function tutorEntries(): Promise<MetadataRoute.Sitemap> {
  const tutors = await getTutorSitemapEntries();
  return tutors.map((tutor) => ({
    url: absoluteUrl(tutorPath(tutor.slug)),
    lastModified: tutor.updatedAt,
    ...(tutor.photoUrl ? { images: [tutor.photoUrl] } : {}),
  }));
}

async function landingEntries(): Promise<MetadataRoute.Sitemap> {
  const [
    subjectCounts,
    districtCounts,
    onlineCounts,
    levelCounts,
    pairs,
    triples,
    levelTowns,
    mediums,
  ] = await Promise.all([
    countLiveTutorsBySubject(),
    countLiveTutorsByDistrict(),
    countOnlineTutorsBySubject(),
    countLiveTutorsByLevel(),
    getSubjectTownPairs(),
    getSubjectTownLevelTriples(),
    getLevelTownCounts(),
    getMediumSubjectCounts(),
  ]);

  const paths: string[] = [
    ...subjectCounts.map((item) => subjectPath(item.slug)),
    ...pairs.map((pair) => subjectTownPath(pair.subject, pair.town)),
    ...triples
      .filter((triple) => triple.count >= MIN_TUTORS_FOR_LEVEL_PAGE)
      .map((triple) => subjectTownLevelPath(triple.subject, triple.town, triple.level)),
    ...Array.from(new Set(pairs.map((pair) => pair.town)), (town) => townPath(town)),
    ...districtCounts.map((item) => districtPath(item.slug)),
    ...onlineCounts.map((item) => onlineSubjectPath(item.slug)),
    ...levelCounts.map((item) => examPath(item.slug)),
    ...levelTowns
      .filter((entry) => entry.count >= MIN_TUTORS_FOR_EXAM_TOWN_PAGE)
      .map((entry) => examTownPath(entry.level, entry.town)),
    ...Array.from(new Set(mediums.map((entry) => entry.medium)), (medium) => mediumPath(medium)),
    ...mediums
      .filter((entry) => entry.count >= MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE)
      .map((entry) => mediumSubjectPath(entry.medium, entry.subject)),
  ];
  return paths.map((path) => ({ url: absoluteUrl(path) }));
}
