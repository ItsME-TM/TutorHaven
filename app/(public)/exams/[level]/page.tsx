import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import {
  countLiveTutorsByLevel,
  getLevelBySlug,
  getLevelTownCounts,
  getLevels,
  getSubjects,
  getTowns,
  listLiveTutors,
} from "@/lib/data";
import { MIN_TUTORS_FOR_EXAM_TOWN_PAGE } from "@/lib/seo/thresholds";
import { examPath, examTownPath, EXAMS_PATH, subjectPath } from "@/lib/routes";

const TOP_TOWN_COUNT = 24;

export async function generateStaticParams() {
  const counts = await countLiveTutorsByLevel();
  return atLeastOne(
    counts.map((item) => ({ level: item.slug })),
    { level: PLACEHOLDER_SLUG },
  );
}

async function loadPage(levelSlug: string) {
  const level = await getLevelBySlug(levelSlug);
  if (!level) {
    return null;
  }
  const tutors = await listLiveTutors({ levelId: level.id });
  if (tutors.length === 0) {
    return null;
  }
  return { level, tutors };
}

export async function generateMetadata({ params }: PageProps<"/exams/[level]">): Promise<Metadata> {
  const { level: levelSlug } = await params;
  const page = await loadPage(levelSlug);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { level, tutors } = page;
  return {
    title: `${level.nameEn} Tuition Classes in Sri Lanka – ${tutors.length} ${tutors.length === 1 ? "Tutor" : "Tutors"}`,
    description: `Find ${level.nameEn} tutors across Sri Lanka. Compare ${tutors.length} ${level.nameEn} classes by subject, town, medium and fees, then call or WhatsApp the tutor directly.`,
    alternates: { canonical: examPath(level.slug) },
  };
}

export default async function ExamPage({ params, searchParams }: PageProps<"/exams/[level]">) {
  const { level: levelSlug } = await params;
  const page = await loadPage(levelSlug);
  if (!page) {
    notFound();
  }
  const { level, tutors } = page;
  const [levels, subjects, towns, levelTowns, levelCounts] = await Promise.all([
    getLevels(),
    getSubjects(),
    getTowns(),
    getLevelTownCounts(),
    countLiveTutorsByLevel(),
  ]);

  // Subjects taught at this level (links to the subject pages).
  const subjectCounts = new Map<number, number>();
  for (const tutor of tutors) {
    const ids = new Set(
      tutor.subjects.filter((item) => item.level.id === level.id).map((item) => item.subject.id),
    );
    for (const id of ids) {
      subjectCounts.set(id, (subjectCounts.get(id) ?? 0) + 1);
    }
  }
  const subjectLinks = subjects
    .filter((subject) => subjectCounts.has(subject.id))
    .sort(
      (first, second) => (subjectCounts.get(second.id) ?? 0) - (subjectCounts.get(first.id) ?? 0),
    )
    .map((subject) => ({
      label: `${level.nameEn} ${subject.nameEn}`,
      note: String(subjectCounts.get(subject.id)),
      href: subjectPath(subject.slug),
    }));

  // Towns with indexable exam pages, busiest first.
  const townLinks = levelTowns
    .filter((entry) => entry.level === level.slug && entry.count >= MIN_TUTORS_FOR_EXAM_TOWN_PAGE)
    .sort((first, second) => second.count - first.count)
    .slice(0, TOP_TOWN_COUNT)
    .flatMap((entry) => {
      const town = towns.find((item) => item.slug === entry.town);
      return town
        ? [
            {
              label: town.nameEn,
              note: String(entry.count),
              href: examTownPath(level.slug, town.slug),
            },
          ]
        : [];
    });

  const levelCountBySlug = new Map(levelCounts.map((item) => [item.slug, item.count]));
  const otherExams = levels
    .filter((entry) => entry.id !== level.id && levelCountBySlug.has(entry.slug))
    .map((entry) => ({ label: entry.nameEn, href: examPath(entry.slug) }));

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: "Grades and exams", path: EXAMS_PATH },
        { name: level.nameEn, path: examPath(level.slug) },
      ]}
      heading={`${level.nameEn} Tuition Classes in Sri Lanka`}
      subheading={<NativeNames item={level} />}
      topic={level.nameEn}
      place="Sri Lanka"
      tutors={tutors}
      basePath={examPath(level.slug)}
      filters={{ searchParams, levels }}
      linkGroups={[
        { title: `${level.nameEn} classes by town`, links: townLinks },
        { title: `${level.nameEn} subjects`, links: subjectLinks },
        { title: "Other grades and exams", links: otherExams },
      ]}
    />
  );
}
