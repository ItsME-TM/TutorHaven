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
  countLiveTutorsBySubject,
  getDistricts,
  getNewestTutors,
  getSubjects,
  listLiveTutors,
  listOnlineTutors,
} from "@/lib/data";
import { districtPath, MAP_PATH, ONLINE_PATH, subjectPath } from "@/lib/routes";
import { websiteSchema } from "@/lib/seo/json-ld";
import { site } from "@/lib/site";
import { CHIP, GLASS_CARD, INTERACTIVE_CARD, REVEAL, revealDelay } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const NEWEST_TUTOR_COUNT = 6;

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
  ] = await Promise.all([
    getSubjects(),
    getDistricts(),
    countLiveTutorsBySubject(),
    countLiveTutorsByDistrict(),
    getNewestTutors(NEWEST_TUTOR_COUNT),
    listOnlineTutors(),
    listLiveTutors({}),
  ]);

  const subjectCountBySlug = new Map(subjectCounts.map((item) => [item.slug, item.count]));
  const districtCountBySlug = new Map(districtCounts.map((item) => [item.slug, item.count]));

  // Only subjects with tutors get a link: empty landing pages return 404.
  const popularSubjects = subjects
    .filter((subject) => subjectCountBySlug.has(subject.slug))
    .sort(
      (first, second) =>
        (subjectCountBySlug.get(second.slug) ?? 0) - (subjectCountBySlug.get(first.slug) ?? 0),
    );
  const districtsWithTutors = districts.filter((district) =>
    districtCountBySlug.has(district.slug),
  );

  return (
    <>
      <JsonLd data={websiteSchema()} />

      <section className="flex flex-col gap-5 py-6 md:py-12">
        <span
          className={`w-fit rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm text-primary ${REVEAL}`}
        >
          {allTutors.length} tutors · {districtsWithTutors.length} districts · online classes
        </span>
        <h1
          className={`max-w-3xl text-4xl font-bold tracking-tight text-balance md:text-6xl ${REVEAL}`}
          style={revealDelay(1)}
        >
          Find the right{" "}
          <span className="bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
            tuition class
          </span>{" "}
          near you
        </h1>
        <p className={`max-w-2xl text-lg text-muted-foreground ${REVEAL}`} style={revealDelay(2)}>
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
          <Link href={ONLINE_PATH} className={cn(buttonVariants({ variant: "outline" }), "gap-2")}>
            <Wifi aria-hidden />
            {onlineTutors.length} online tutors
          </Link>
        </div>
      </section>

      <section id="subjects" className="flex scroll-mt-20 flex-col gap-3">
        <h2 className="text-xl font-semibold">Popular subjects</h2>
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

      <section
        id="districts"
        className="grid scroll-mt-20 items-start gap-8 md:grid-cols-[minmax(0,300px)_1fr]"
      >
        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Tutors by district</h2>
          <DistrictMap districts={districts} countBySlug={districtCountBySlug} />
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold md:invisible">Browse by district</h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {districts.map((district) => {
              const count = districtCountBySlug.get(district.slug) ?? 0;
              const label = (
                <>
                  <span className="font-medium">{district.nameEn}</span>
                  <span className="text-xs text-muted-foreground">
                    {count === 0 ? "No tutors yet" : `${count} ${count === 1 ? "tutor" : "tutors"}`}
                  </span>
                </>
              );
              return (
                <li key={district.id}>
                  {count > 0 ? (
                    <Link
                      href={districtPath(district.slug)}
                      className={cn(
                        "flex flex-col px-3 py-2 text-sm",
                        GLASS_CARD,
                        INTERACTIVE_CARD,
                      )}
                    >
                      {label}
                    </Link>
                  ) : (
                    <div className="flex flex-col rounded-xl border border-dashed px-3 py-2 text-sm opacity-50">
                      {label}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Newest tutors</h2>
        <TutorList tutors={newestTutors} />
      </section>

      <section
        className={cn(
          "flex flex-col items-start gap-3 p-6 md:flex-row md:items-center md:justify-between md:p-8",
          GLASS_CARD,
          "border-primary/30 bg-gradient-to-br from-primary/15 to-card/70",
        )}
      >
        <div>
          <h2 className="text-2xl font-semibold">Are you a tutor?</h2>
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
