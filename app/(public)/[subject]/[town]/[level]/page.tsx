import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MIN_TUTORS_FOR_LEVEL_PAGE } from "@/lib/seo/thresholds";
import { LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import {
  getLevelBySlug,
  getSubjectBySlug,
  getSubjectTownLevelTriples,
  getTownBySlug,
  listLiveTutors,
} from "@/lib/data";
import {
  subjectPath,
  subjectSlugFromParam,
  subjectTownLevelPath,
  subjectTownPath,
  examTownPath,
} from "@/lib/routes";

export async function generateStaticParams() {
  const triples = await getSubjectTownLevelTriples();
  return atLeastOne(
    triples.map((triple) => ({
      subject: subjectPath(triple.subject).slice(1),
      town: triple.town,
      level: triple.level,
    })),
    {
      subject: subjectPath(PLACEHOLDER_SLUG).slice(1),
      town: PLACEHOLDER_SLUG,
      level: PLACEHOLDER_SLUG,
    },
  );
}

async function loadPage(subjectParam: string, townSlug: string, levelSlug: string) {
  const subjectSlug = subjectSlugFromParam(subjectParam);
  const [subject, town, level] = await Promise.all([
    subjectSlug ? getSubjectBySlug(subjectSlug) : null,
    getTownBySlug(townSlug),
    getLevelBySlug(levelSlug),
  ]);
  if (!subject || !town || !level) {
    return null;
  }
  const tutors = await listLiveTutors({
    subjectId: subject.id,
    townId: town.id,
    levelId: level.id,
  });
  if (tutors.length === 0) {
    return null;
  }
  return { subject, town, level, tutors };
}

export async function generateMetadata({
  params,
}: PageProps<"/[subject]/[town]/[level]">): Promise<Metadata> {
  const { subject: subjectParam, town: townSlug, level: levelSlug } = await params;
  const page = await loadPage(subjectParam, townSlug, levelSlug);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { subject, town, level, tutors } = page;
  return {
    title: `${level.nameEn} ${subject.nameEn} Tuition in ${town.nameEn}`,
    description: `${tutors.length} ${level.nameEn} ${subject.nameEn} ${tutors.length === 1 ? "tutor" : "tutors"} in ${town.nameEn}. Compare medium, class type and fees, then call or WhatsApp.`,
    alternates: { canonical: subjectTownLevelPath(subject.slug, town.slug, level.slug) },
    // Too few tutors for a strong page: keep it out of Google but let links be followed.
    robots: tutors.length < MIN_TUTORS_FOR_LEVEL_PAGE ? { index: false, follow: true } : undefined,
  };
}

export default async function LevelPage({ params }: PageProps<"/[subject]/[town]/[level]">) {
  const { subject: subjectParam, town: townSlug, level: levelSlug } = await params;
  const page = await loadPage(subjectParam, townSlug, levelSlug);
  if (!page) {
    notFound();
  }
  const { subject, town, level, tutors } = page;

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: `${subject.nameEn} tuition`, path: subjectPath(subject.slug) },
        { name: town.nameEn, path: subjectTownPath(subject.slug, town.slug) },
        { name: level.nameEn, path: subjectTownLevelPath(subject.slug, town.slug, level.slug) },
      ]}
      heading={`${level.nameEn} ${subject.nameEn} Tuition in ${town.nameEn}`}
      subheading={
        <>
          <NativeNames item={level} /> · <NativeNames item={town} />
        </>
      }
      topic={`${level.nameEn} ${subject.nameEn}`}
      place={town.nameEn}
      tutors={tutors}
      basePath={subjectTownLevelPath(subject.slug, town.slug, level.slug)}
      linkGroups={[
        {
          title: "See more",
          links: [
            {
              label: `All ${subject.nameEn} classes in ${town.nameEn}`,
              href: subjectTownPath(subject.slug, town.slug),
            },
            { label: `${subject.nameEn} across Sri Lanka`, href: subjectPath(subject.slug) },
            {
              label: `All ${level.nameEn} classes in ${town.nameEn}`,
              href: examTownPath(level.slug, town.slug),
            },
          ],
        },
      ]}
    />
  );
}
