import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import {
  getSubjectBySlug,
  getLevels,
  getSubjectTownLevelTriples,
  getSubjectTownPairs,
  getSubjects,
  getTownBySlug,
  getTowns,
  listLiveTutors,
  listTutorsNearTown,
} from "@/lib/data";
import { distanceKm } from "@/lib/geo";
import {
  subjectPath,
  subjectSlugFromParam,
  subjectTownLevelPath,
  subjectTownPath,
  townPath,
} from "@/lib/routes";

const NEARBY_TOWN_COUNT = 6;
// Short pages also list tutors from nearby towns so parents still have a choice.
const SHORT_PAGE_TUTORS = 3;
const NEARBY_RADIUS_KM = 30;
const NEARBY_TUTOR_COUNT = 6;

export async function generateStaticParams() {
  const pairs = await getSubjectTownPairs();
  return atLeastOne(
    pairs.map((pair) => ({ subject: subjectPath(pair.subject).slice(1), town: pair.town })),
    { subject: subjectPath(PLACEHOLDER_SLUG).slice(1), town: PLACEHOLDER_SLUG },
  );
}

async function loadPage(subjectParam: string, townSlug: string) {
  const subjectSlug = subjectSlugFromParam(subjectParam);
  const [subject, town] = await Promise.all([
    subjectSlug ? getSubjectBySlug(subjectSlug) : null,
    getTownBySlug(townSlug),
  ]);
  if (!subject || !town) {
    return null;
  }
  const tutors = await listLiveTutors({ subjectId: subject.id, townId: town.id });
  // Thin-content rule: a subject + town page needs at least one live tutor.
  if (tutors.length === 0) {
    return null;
  }
  return { subject, town, tutors };
}

export async function generateMetadata({
  params,
}: PageProps<"/[subject]/[town]">): Promise<Metadata> {
  const { subject: subjectParam, town: townSlug } = await params;
  const page = await loadPage(subjectParam, townSlug);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { subject, town, tutors } = page;
  return {
    title: `${subject.nameEn} Tuition in ${town.nameEn} – ${tutors.length} ${tutors.length === 1 ? "Tutor" : "Tutors"}`,
    description: `${subject.nameEn} classes in ${town.nameEn}: compare ${tutors.length} local ${tutors.length === 1 ? "tutor" : "tutors"} by grade, medium and fees, then call or WhatsApp directly.`,
    alternates: { canonical: subjectTownPath(subject.slug, town.slug) },
  };
}

export default async function SubjectTownPage({
  params,
  searchParams,
}: PageProps<"/[subject]/[town]">) {
  const { subject: subjectParam, town: townSlug } = await params;
  const page = await loadPage(subjectParam, townSlug);
  if (!page) {
    notFound();
  }
  const { subject, town, tutors } = page;
  const [pairs, allTowns, allSubjects, levels, triples, nearbyTutors] = await Promise.all([
    getSubjectTownPairs(),
    getTowns(),
    getSubjects(),
    getLevels(),
    getSubjectTownLevelTriples(),
    tutors.length < SHORT_PAGE_TUTORS
      ? listTutorsNearTown(town.slug, {
          subjectId: subject.id,
          radiusKm: NEARBY_RADIUS_KM,
          limit: NEARBY_TUTOR_COUNT,
        })
      : [],
  ]);

  // Grade / exam pages for this subject in this town.
  const levelLinks = triples
    .filter((triple) => triple.subject === subject.slug && triple.town === town.slug)
    .flatMap((triple) => {
      const level = levels.find((entry) => entry.slug === triple.level);
      return level
        ? [
            {
              label: `${level.nameEn} ${subject.nameEn}`,
              note: String(triple.count),
              href: subjectTownLevelPath(subject.slug, town.slug, level.slug),
            },
          ]
        : [];
    });

  // Same subject in the closest other towns that have tutors.
  const townsWithSubject = new Set(
    pairs.filter((pair) => pair.subject === subject.slug).map((pair) => pair.town),
  );
  const nearbyTowns = allTowns
    .filter((entry) => entry.id !== town.id && townsWithSubject.has(entry.slug))
    .map((entry) => ({ entry, distance: distanceKm(town, entry) }))
    .sort((first, second) => first.distance - second.distance)
    .slice(0, NEARBY_TOWN_COUNT);

  // Other subjects taught in this town.
  const subjectsInTown = new Set(
    pairs.filter((pair) => pair.town === town.slug).map((pair) => pair.subject),
  );
  const otherSubjects = allSubjects.filter(
    (entry) => entry.id !== subject.id && subjectsInTown.has(entry.slug),
  );

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: `${subject.nameEn} tuition`, path: subjectPath(subject.slug) },
        { name: town.nameEn, path: subjectTownPath(subject.slug, town.slug) },
      ]}
      heading={`${subject.nameEn} Tuition in ${town.nameEn}`}
      subheading={
        <>
          <NativeNames item={subject} /> · <NativeNames item={town} />
        </>
      }
      topic={subject.nameEn}
      place={town.nameEn}
      tutors={tutors}
      basePath={subjectTownPath(subject.slug, town.slug)}
      filters={{ searchParams, levels }}
      nearby={{
        title: `More ${subject.nameEn} tutors near ${town.nameEn}`,
        tutors: nearbyTutors.map((entry) => entry.tutor),
      }}
      linkGroups={[
        { title: "By grade or exam", links: levelLinks },
        {
          title: `${subject.nameEn} classes near ${town.nameEn}`,
          links: nearbyTowns.map(({ entry, distance }) => ({
            label: entry.nameEn,
            note: `${Math.round(distance)} km`,
            href: subjectTownPath(subject.slug, entry.slug),
          })),
        },
        {
          title: `Other subjects in ${town.nameEn}`,
          links: [
            ...otherSubjects.map((entry) => ({
              label: entry.nameEn,
              href: subjectTownPath(entry.slug, town.slug),
            })),
            { label: `All classes in ${town.nameEn}`, href: townPath(town.slug) },
          ],
        },
      ]}
    />
  );
}
