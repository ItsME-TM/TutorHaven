import type { Metadata } from "next";
import { preconnect } from "react-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DistrictMap } from "@/components/district-map";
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
import { MAP_PATH } from "@/lib/routes";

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

  return (
    <div className="flex flex-col gap-10">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Tutor map", path: MAP_PATH },
        ]}
      />
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Tutor map of Sri Lanka</h1>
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

      <section className="grid items-start gap-8 md:grid-cols-[minmax(0,320px)_1fr]">
        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Browse by district</h2>
          <DistrictMap districts={districts} countBySlug={countBySlug} />
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Online classes (no pin needed)</h2>
          <TutorList tutors={onlineTutors} emptyMessage="No tutors teach online yet." />
        </div>
      </section>
    </div>
  );
}
