import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import {
  getDistricts,
  getLevels,
  getSubjectTownPairs,
  getSubjects,
  getLevelTownCounts,
  getTownBySlug,
  getTowns,
  listLiveTutors,
  listTutorsNearTown,
} from "@/lib/data";
import { distanceKm } from "@/lib/geo";
import { districtPath, examTownPath, subjectTownPath, townPath } from "@/lib/routes";

const NEARBY_TOWN_COUNT = 8;
const SHORT_PAGE_TUTORS = 3;
const NEARBY_RADIUS_KM = 25;
const NEARBY_TUTOR_COUNT = 6;

export async function generateStaticParams() {
  const pairs = await getSubjectTownPairs();
  const townSlugs = new Set(pairs.map((pair) => pair.town));
  return atLeastOne(
    Array.from(townSlugs, (town) => ({ town })),
    { town: PLACEHOLDER_SLUG },
  );
}

async function loadPage(townSlug: string) {
  const town = await getTownBySlug(townSlug);
  if (!town) {
    return null;
  }
  const tutors = await listLiveTutors({ townId: town.id });
  if (tutors.length === 0) {
    return null;
  }
  return { town, tutors };
}

export async function generateMetadata({
  params,
}: PageProps<"/tuition-in/[town]">): Promise<Metadata> {
  const { town: townSlug } = await params;
  const page = await loadPage(townSlug);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { town, tutors } = page;
  return {
    title: `Tuition Classes in ${town.nameEn} – All Subjects`,
    description: `${tutors.length} ${tutors.length === 1 ? "tutor" : "tutors"} in ${town.nameEn} for O/L, A/L, Grade 5 and more. Compare subjects, medium and fees, then call or WhatsApp.`,
    alternates: { canonical: townPath(town.slug) },
  };
}

export default async function TownPage({ params, searchParams }: PageProps<"/tuition-in/[town]">) {
  const { town: townSlug } = await params;
  const page = await loadPage(townSlug);
  if (!page) {
    notFound();
  }
  const { town, tutors } = page;
  const [pairs, subjects, districts, levels, allTowns, levelTowns, nearbyTutors] =
    await Promise.all([
      getSubjectTownPairs(),
      getSubjects(),
      getDistricts(),
      getLevels(),
      getTowns(),
      getLevelTownCounts(),
      tutors.length < SHORT_PAGE_TUTORS
        ? listTutorsNearTown(town.slug, { radiusKm: NEARBY_RADIUS_KM, limit: NEARBY_TUTOR_COUNT })
        : [],
    ]);
  const district = districts.find((entry) => entry.id === town.districtId);

  const subjectsInTown = new Set(
    pairs.filter((pair) => pair.town === town.slug).map((pair) => pair.subject),
  );
  const subjectLinks = subjects
    .filter((subject) => subjectsInTown.has(subject.slug))
    .map((subject) => ({ label: subject.nameEn, href: subjectTownPath(subject.slug, town.slug) }));

  // Exam pages for this town, in level order.
  const examLinks = levels.flatMap((level) => {
    const entry = levelTowns.find((item) => item.level === level.slug && item.town === town.slug);
    return entry
      ? [
          {
            label: `${level.nameEn} classes`,
            note: String(entry.count),
            href: examTownPath(level.slug, town.slug),
          },
        ]
      : [];
  });

  // Closest other towns that have tutors.
  const townsWithTutors = new Set(pairs.map((pair) => pair.town));
  const nearbyTowns = allTowns
    .filter((entry) => entry.id !== town.id && townsWithTutors.has(entry.slug))
    .map((entry) => ({ entry, distance: distanceKm(town, entry) }))
    .sort((first, second) => first.distance - second.distance)
    .slice(0, NEARBY_TOWN_COUNT);

  const breadcrumbs = [{ name: "Home", path: "/" }];
  if (district) {
    breadcrumbs.push({ name: `${district.nameEn} District`, path: districtPath(district.slug) });
  }
  breadcrumbs.push({ name: town.nameEn, path: townPath(town.slug) });

  return (
    <LandingPage
      breadcrumbs={breadcrumbs}
      heading={`Tuition Classes in ${town.nameEn}`}
      subheading={<NativeNames item={town} />}
      topic="tuition"
      place={town.nameEn}
      tutors={tutors}
      basePath={townPath(town.slug)}
      filters={{ searchParams, levels }}
      nearby={{
        title: `More tutors near ${town.nameEn}`,
        tutors: nearbyTutors.map((entry) => entry.tutor),
      }}
      linkGroups={[
        { title: `Subjects taught in ${town.nameEn}`, links: subjectLinks },
        { title: `By grade or exam in ${town.nameEn}`, links: examLinks },
        {
          title: `Tuition near ${town.nameEn}`,
          links: nearbyTowns.map(({ entry, distance }) => ({
            label: entry.nameEn,
            note: `${Math.round(distance)} km`,
            href: townPath(entry.slug),
          })),
        },
      ]}
    />
  );
}
