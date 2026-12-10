import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Map as MapIcon, Wifi } from "lucide-react";
import { DistrictMap } from "@/components/district-map";
import { JsonLd } from "@/components/json-ld";
import { SearchForm } from "@/components/search-form";
import { TutorList } from "@/components/tutor-list";
import { buttonVariants } from "@/components/ui/button";
import {
  countLiveTutorsByDistrict,
  countLiveTutorsByLevel,
  countLiveTutorsBySubject,
  getDistricts,
  getLevels,
  getNewestTutors,
  getSubjects,
  listLiveTutors,
  listOnlineTutors,
} from "@/lib/data";
import { GUIDES } from "@/lib/guides";
import {
  districtPath,
  examPath,
  guidePath,
  GUIDES_PATH,
  MAP_PATH,
  ONLINE_PATH,
  subjectPath,
  TOWNS_PATH,
} from "@/lib/routes";
import { websiteSchema } from "@/lib/seo/json-ld";
import { site } from "@/lib/site";
import { CHIP, GLASS_CARD, REVEAL, revealDelay } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const NEWEST_TUTOR_COUNT = 6;
const HOME_GUIDE_COUNT = 3;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [
    subjects,
    districts,
    subjectCounts,
    districtCounts,
    newestTutors,
    onlineTutors,
    allTutors,
    levels,
    levelCounts,
  ] = await Promise.all([
    getSubjects(),
    getDistricts(),
    countLiveTutorsBySubject(),
    countLiveTutorsByDistrict(),
    getNewestTutors(NEWEST_TUTOR_COUNT),
    listOnlineTutors(),
    listLiveTutors({}),
    getLevels(),
    countLiveTutorsByLevel(),
  ]);
  const levelCountBySlug = new Map(levelCounts.map((item) => [item.slug, item.count]));
  const levelsWithTutors = levels.filter((level) => levelCountBySlug.has(level.slug));

  const subjectCountBySlug = new Map(subjectCounts.map((item) => [item.slug, item.count]));
  const districtCountBySlug = new Map(districtCounts.map((item) => [item.slug, item.count]));

  // Only subjects with tutors get a link: empty landing pages return 404.
  const popularSubjects = subjects
    .filter((subject) => subjectCountBySlug.has(subject.slug))
    .sort(
      (first, second) =>
        (subjectCountBySlug.get(second.slug) ?? 0) - (subjectCountBySlug.get(first.slug) ?? 0),
    );
  // Busiest districts first, so the most useful links come first.
  const districtsWithTutors = districts
    .filter((district) => districtCountBySlug.has(district.slug))
    .sort(
      (first, second) =>
        (districtCountBySlug.get(second.slug) ?? 0) - (districtCountBySlug.get(first.slug) ?? 0),
    );

  return (
    <>
      <JsonLd data={websiteSchema()} />

      <section
        id="districts"
        className="grid scroll-mt-20 items-start gap-6 md:grid-cols-[1fr_260px] md:gap-10 md:pt-4"
      >
        <div className="flex min-w-0 flex-col gap-4">
          <span
            className={`w-fit rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm text-primary ${REVEAL}`}
          >
            {allTutors.length} tutors · {districtsWithTutors.length} districts · online classes
          </span>
          <h1
            className={`max-w-3xl text-3xl font-bold tracking-tight text-balance md:text-5xl ${REVEAL}`}
            style={revealDelay(1)}
          >
            Find the right{" "}
            <span className="bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
              tuition class
            </span>{" "}
            near you
          </h1>
          <p
            className={`max-w-2xl text-muted-foreground md:text-lg ${REVEAL}`}
            style={revealDelay(2)}
          >
            {site.tagline}. Search by subject, grade or town, then call or WhatsApp the tutor
            directly.
          </p>
          <div className={REVEAL} style={revealDelay(3)}>
            <SearchForm className="max-w-xl" />
          </div>
          <div className={`flex flex-wrap gap-3 ${REVEAL}`} style={revealDelay(4)}>
            <Link href={MAP_PATH} className={cn(buttonVariants({ variant: "outline" }), "gap-2")}>
              <MapIcon aria-hidden />
              Open the tutor map
            </Link>
            <Link
              href={ONLINE_PATH}
              className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
            >
              <Wifi aria-hidden />
              {onlineTutors.length} online tutors
            </Link>
          </div>
          <section id="subjects" className="flex scroll-mt-20 flex-col gap-2 pt-2">
            <h2 className="text-lg font-semibold">Popular subjects</h2>
            <ul className="flex flex-wrap gap-2">
              {popularSubjects.map((subject, index) => (
                <li key={subject.id} className={REVEAL} style={revealDelay(index)}>
                  <Link href={subjectPath(subject.slug)} className={CHIP}>
                    {subject.nameEn}
                    <span className="text-muted-foreground">
                      {subjectCountBySlug.get(subject.slug)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">By grade or exam</h2>
            <ul className="flex flex-wrap gap-2">
              {levelsWithTutors.map((level, index) => (
                <li key={level.id} className={REVEAL} style={revealDelay(index)}>
                  <Link href={examPath(level.slug)} className={CHIP}>
                    {level.nameEn}
                    <span className="text-muted-foreground">
                      {levelCountBySlug.get(level.slug)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">Tutors by district</h2>
            <ul className="flex flex-wrap gap-2">
              {districtsWithTutors.map((district, index) => (
                <li key={district.id} className={REVEAL} style={revealDelay(index)}>
                  <Link href={districtPath(district.slug)} className={CHIP}>
                    {district.nameEn}
                    <span className="text-muted-foreground">
                      {districtCountBySlug.get(district.slug)}
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href={TOWNS_PATH} className={CHIP}>
                  All towns
                </Link>
              </li>
            </ul>
          </section>
        </div>
        {/* The district map sits beside the hero on desktop; phones use the district links instead. */}
        <DistrictMap
          districts={districts}
          countBySlug={districtCountBySlug}
          className="max-md:hidden"
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Newest tutors</h2>
        <TutorList tutors={newestTutors} />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-semibold">Guides for parents</h2>
          <Link href={GUIDES_PATH} className="text-sm text-primary hover:underline">
            All guides
          </Link>
        </div>
        <ul className="grid gap-3 md:grid-cols-3">
          {GUIDES.slice(0, HOME_GUIDE_COUNT).map((guide) => (
            <li key={guide.slug}>
              <Link
                href={guidePath(guide.slug)}
                className={cn(
                  "flex h-full flex-col gap-1 p-4",
                  GLASS_CARD,
                  "hover:border-primary/40",
                )}
              >
                <span className="font-medium text-balance">{guide.title}</span>
                <span className="text-sm text-muted-foreground">{guide.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        className={cn(
          "flex flex-col items-start gap-3 p-5 md:flex-row md:items-center md:justify-between md:p-6",
          GLASS_CARD,
          "border-primary/30 bg-gradient-to-br from-primary/15 to-card/70",
        )}
      >
        <div>
          <h2 className="text-xl font-semibold">Are you a tutor?</h2>
          <p className="text-muted-foreground">
            Get a free profile that parents can find on Google and on the map.
          </p>
        </div>
        <Link href="/join" className={cn(buttonVariants({ size: "lg" }), "h-11 gap-2 px-5")}>
          List your class free
          <ArrowRight aria-hidden />
        </Link>
      </section>
    </>
  );
}
