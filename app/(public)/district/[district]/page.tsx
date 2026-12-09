import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import {
  countLiveTutorsByDistrict,
  getDistrictBySlug,
  getLevels,
  listLiveTutors,
} from "@/lib/data";
import type { Town } from "@/lib/data/types";
import { districtPath, townPath } from "@/lib/routes";

export async function generateStaticParams() {
  const counts = await countLiveTutorsByDistrict();
  return atLeastOne(
    counts.map((item) => ({ district: item.slug })),
    { district: PLACEHOLDER_SLUG },
  );
}

async function loadPage(districtSlug: string) {
  const district = await getDistrictBySlug(districtSlug);
  if (!district) {
    return null;
  }
  const tutors = await listLiveTutors({ districtId: district.id });
  if (tutors.length === 0) {
    return null;
  }
  return { district, tutors };
}

export async function generateMetadata({
  params,
}: PageProps<"/district/[district]">): Promise<Metadata> {
  const { district: districtSlug } = await params;
  const page = await loadPage(districtSlug);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { district, tutors } = page;
  return {
    title: `Tuition Classes in ${district.nameEn} District`,
    description: `${tutors.length} ${tutors.length === 1 ? "tutor" : "tutors"} across ${district.nameEn} District, ${district.province} Province. Find classes by town and subject.`,
    alternates: { canonical: districtPath(district.slug) },
  };
}

export default async function DistrictPage({
  params,
  searchParams,
}: PageProps<"/district/[district]">) {
  const { district: districtSlug } = await params;
  const page = await loadPage(districtSlug);
  if (!page) {
    notFound();
  }
  const { district, tutors } = page;
  const levels = await getLevels();

  const townCounts = new Map<number, { town: Town; count: number }>();
  for (const tutor of tutors) {
    for (const item of tutor.locations) {
      if (item.district.id !== district.id) {
        continue;
      }
      const entry = townCounts.get(item.town.id) ?? { town: item.town, count: 0 };
      entry.count += 1;
      townCounts.set(item.town.id, entry);
    }
  }
  const townLinks = Array.from(townCounts.values())
    .sort((first, second) => first.town.nameEn.localeCompare(second.town.nameEn))
    .map((entry) => ({
      label: entry.town.nameEn,
      note: String(entry.count),
      href: townPath(entry.town.slug),
    }));

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: `${district.nameEn} District`, path: districtPath(district.slug) },
      ]}
      heading={`Tuition Classes in ${district.nameEn} District`}
      subheading={
        <>
          <NativeNames item={district} /> · {district.province} Province
        </>
      }
      topic="tuition"
      place={`${district.nameEn} District`}
      tutors={tutors}
      basePath={districtPath(district.slug)}
      filters={{ searchParams, levels }}
      linkGroups={[{ title: `Towns in ${district.nameEn} with tutors`, links: townLinks }]}
    />
  );
}
