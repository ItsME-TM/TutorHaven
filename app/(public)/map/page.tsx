import type { Metadata } from "next";
import Link from "next/link";
import { preconnect } from "react-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { TutorList } from "@/components/tutor-list";
import { TutorMap } from "@/components/tutor-map";
import {
  countLiveTutorsByDistrict,
  getDistricts,
  getLevels,
  getMapPoints,
  getSubjects,
  listOnlineTutors,
} from "@/lib/data";
import { MAP_TILE_ORIGIN } from "@/lib/map-config";
import { districtPath, MAP_PATH, TOWNS_PATH } from "@/lib/routes";
import { CHIP } from "@/lib/ui-classes";

export const metadata: Metadata = {
  title: "Tutor Map of Sri Lanka",
  description:
    "Find tuition classes near you on a map of Sri Lanka. Filter by subject, grade and medium, then call or WhatsApp the tutor.",
  alternates: { canonical: MAP_PATH },
};

// The only public page that ships client JS beyond the particle background (CLAUDE.md rule).
export default async function MapPage() {
  // Start the TLS handshake with the tile server while the map script is still loading.
  preconnect(MAP_TILE_ORIGIN, { crossOrigin: "anonymous" });
  const [points, subjects, levels, districts, districtCounts, onlineTutors] = await Promise.all([
    getMapPoints(),
    getSubjects(),
    getLevels(),
    getDistricts(),
    countLiveTutorsByDistrict(),
    listOnlineTutors(),
  ]);

  // Only offer filter values that at least one pin has.
  const subjectSlugsOnMap = new Set(points.flatMap((point) => point.subjectSlugs));
  const levelSlugsOnMap = new Set(points.flatMap((point) => point.levelSlugs));
  const countBySlug = new Map(districtCounts.map((item) => [item.slug, item.count]));
  // The big map is already on this page, so districts show as plain links (crawlable, and
  // still usable if the map fails to load). Busiest districts first.
  const districtsWithTutors = districts
    .filter((district) => (countBySlug.get(district.slug) ?? 0) > 0)
    .sort(
      (first, second) => (countBySlug.get(second.slug) ?? 0) - (countBySlug.get(first.slug) ?? 0),
    );

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Tutor map", path: MAP_PATH },
        ]}
      />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Tutor map of Sri Lanka</h1>
        <p className="max-w-3xl text-muted-foreground">
          Zoom in to find classes near home or school. Tap a group of pins to zoom, or tap a pin to
          see the tutor.
        </p>
      </header>

      <TutorMap
        points={points}
        subjects={subjects.filter((subject) => subjectSlugsOnMap.has(subject.slug))}
        levels={levels.filter((level) => levelSlugsOnMap.has(level.slug))}
      />

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Browse by district</h2>
        <ul className="flex flex-wrap gap-2">
          {districtsWithTutors.map((district) => (
            <li key={district.id}>
              <Link href={districtPath(district.slug)} className={CHIP}>
                {district.nameEn}
                <span className="text-muted-foreground">{countBySlug.get(district.slug)}</span>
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

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Online classes (no pin needed)</h2>
        <TutorList tutors={onlineTutors} emptyMessage="No tutors teach online yet." />
      </section>
    </div>
  );
}
