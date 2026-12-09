import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import {
  getLevelBySlug,
  getLevelTownCounts,
  getLevels,
  getSubjectTownLevelTriples,
  getSubjects,
  getTownBySlug,
  getTowns,
  listLiveTutors,
  listTutorsNearTown,
} from "@/lib/data";
import { distanceKm } from "@/lib/geo";
import {
  examPath,
  examTownPath,
  EXAMS_PATH,
  subjectTownLevelPath,
  subjectTownPath,
  townPath,
} from "@/lib/routes";
import { MIN_TUTORS_FOR_EXAM_TOWN_PAGE, MIN_TUTORS_FOR_LEVEL_PAGE } from "@/lib/seo/thresholds";

const NEARBY_TOWN_COUNT = 6;
const NEARBY_RADIUS_KM = 30;
const NEARBY_TUTOR_COUNT = 6;
const SHORT_PAGE_TUTORS = 3;

export async function generateStaticParams() {
  const pairs = await getLevelTownCounts();
  return atLeastOne(
    pairs.map((pair) => ({ level: pair.level, town: pair.town })),
    { level: PLACEHOLDER_SLUG, town: PLACEHOLDER_SLUG },
  );
}

async function loadPage(levelSlug: string, townSlug: string) {
  const [level, town] = await Promise.all([getLevelBySlug(levelSlug), getTownBySlug(townSlug)]);
  if (!level || !town) {
    return null;
  }
  const tutors = await listLiveTutors({ levelId: level.id, townId: town.id });
  if (tutors.length === 0) {
    return null;
  }
  return { level, town, tutors };
}

export async function generateMetadata({
  params,
}: PageProps<"/exams/[level]/[town]">): Promise<Metadata> {
  const { level: levelSlug, town: townSlug } = await params;
  const page = await loadPage(levelSlug, townSlug);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { level, town, tutors } = page;
  return {
    title: `${level.nameEn} Tuition Classes in ${town.nameEn} – ${tutors.length} ${tutors.length === 1 ? "Tutor" : "Tutors"}`,
    description: `${level.nameEn} classes in ${town.nameEn}: compare ${tutors.length} local ${tutors.length === 1 ? "tutor" : "tutors"} by subject, medium and fees, then call or WhatsApp directly.`,
    alternates: { canonical: examTownPath(level.slug, town.slug) },
    robots:
      tutors.length < MIN_TUTORS_FOR_EXAM_TOWN_PAGE ? { index: false, follow: true } : undefined,
  };
}

export default async function ExamTownPage({
  params,
  searchParams,
}: PageProps<"/exams/[level]/[town]">) {
  const { level: levelSlug, town: townSlug } = await params;
  const page = await loadPage(levelSlug, townSlug);
  if (!page) {
    notFound();
  }
  const { level, town, tutors } = page;
  const [levels, subjects, allTowns, levelTowns, triples, nearbyTutors] = await Promise.all([
    getLevels(),
    getSubjects(),
    getTowns(),
    getLevelTownCounts(),
    getSubjectTownLevelTriples(),
    tutors.length < SHORT_PAGE_TUTORS
      ? listTutorsNearTown(town.slug, {
          levelId: level.id,
          radiusKm: NEARBY_RADIUS_KM,
          limit: NEARBY_TUTOR_COUNT,
        })
      : [],
  ]);

  // Subject pages for this exam in this town: the level page when it is strong
  // enough to be indexed, otherwise the subject + town page.
  const subjectLinks = triples
    .filter((triple) => triple.level === level.slug && triple.town === town.slug)
    .sort((first, second) => second.count - first.count)
    .flatMap((triple) => {
      const subject = subjects.find((entry) => entry.slug === triple.subject);
      if (!subject) {
        return [];
      }
      return [
        {
          label: `${level.nameEn} ${subject.nameEn}`,
          note: String(triple.count),
          href:
            triple.count >= MIN_TUTORS_FOR_LEVEL_PAGE
              ? subjectTownLevelPath(subject.slug, town.slug, level.slug)
              : subjectTownPath(subject.slug, town.slug),
        },
      ];
    });

  const townsWithLevel = new Set(
    levelTowns
      .filter((entry) => entry.level === level.slug && entry.count >= MIN_TUTORS_FOR_EXAM_TOWN_PAGE)
      .map((entry) => entry.town),
  );
  const nearbyTowns = allTowns
    .filter((entry) => entry.id !== town.id && townsWithLevel.has(entry.slug))
    .map((entry) => ({ entry, distance: distanceKm(town, entry) }))
    .sort((first, second) => first.distance - second.distance)
    .slice(0, NEARBY_TOWN_COUNT);

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: "Grades and exams", path: EXAMS_PATH },
        { name: level.nameEn, path: examPath(level.slug) },
        { name: town.nameEn, path: examTownPath(level.slug, town.slug) },
      ]}
      heading={`${level.nameEn} Tuition Classes in ${town.nameEn}`}
      subheading={
        <>
          <NativeNames item={level} /> · <NativeNames item={town} />
        </>
      }
      topic={level.nameEn}
      place={town.nameEn}
      tutors={tutors}
      basePath={examTownPath(level.slug, town.slug)}
      filters={{ searchParams, levels }}
      nearby={{
        title: `More ${level.nameEn} tutors near ${town.nameEn}`,
        tutors: nearbyTutors.map((entry) => entry.tutor),
      }}
      linkGroups={[
        { title: `${level.nameEn} subjects in ${town.nameEn}`, links: subjectLinks },
        {
          title: `${level.nameEn} classes near ${town.nameEn}`,
          links: nearbyTowns.map(({ entry, distance }) => ({
            label: entry.nameEn,
            note: `${Math.round(distance)} km`,
            href: examTownPath(level.slug, entry.slug),
          })),
        },
        {
          title: "See more",
          links: [
            { label: `All classes in ${town.nameEn}`, href: townPath(town.slug) },
            { label: `${level.nameEn} across Sri Lanka`, href: examPath(level.slug) },
          ],
        },
      ]}
    />
  );
}
