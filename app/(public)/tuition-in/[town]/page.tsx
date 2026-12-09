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
  getTownBySlug,
  listLiveTutors,
} from "@/lib/data";
import { districtPath, subjectTownPath, townPath } from "@/lib/routes";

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
  const [pairs, subjects, districts, levels] = await Promise.all([
    getSubjectTownPairs(),
    getSubjects(),
    getDistricts(),
    getLevels(),
  ]);
  const district = districts.find((entry) => entry.id === town.districtId);

  const subjectsInTown = new Set(
    pairs.filter((pair) => pair.town === town.slug).map((pair) => pair.subject),
  );
  const subjectLinks = subjects
    .filter((subject) => subjectsInTown.has(subject.slug))
    .map((subject) => ({ label: subject.nameEn, href: subjectTownPath(subject.slug, town.slug) }));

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
      linkGroups={[{ title: `Subjects taught in ${town.nameEn}`, links: subjectLinks }]}
    />
  );
}
