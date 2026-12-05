import type { MapPoint, Tutor } from "./types";

/**
 * Map pins. Privacy rule from docs/PLAN.md: a pin sits at the town centre,
 * nudged a little so tutors in one town do not stack, unless the tutor opted
 * in to show their class venue. A home address is never used.
 */

const METERS_PER_DEGREE_LAT = 111_000;
const MIN_OFFSET_METERS = 250;
const MAX_OFFSET_METERS = 700;

/** Small stable hash, so a tutor's pin does not jump between page loads. */
function stableHash(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Town centre moved 250–700 m in a direction picked from the key. */
export function offsetFromTownCentre(lat: number, lng: number, key: string) {
  const hash = stableHash(key);
  const angle = ((hash % 360) * Math.PI) / 180;
  const share = ((hash >>> 9) % 1000) / 1000;
  const distanceMeters = MIN_OFFSET_METERS + share * (MAX_OFFSET_METERS - MIN_OFFSET_METERS);

  const latOffset = (Math.sin(angle) * distanceMeters) / METERS_PER_DEGREE_LAT;
  const lngOffset =
    (Math.cos(angle) * distanceMeters) / (METERS_PER_DEGREE_LAT * Math.cos((lat * Math.PI) / 180));
  return { lat: lat + latOffset, lng: lng + lngOffset };
}

export function buildMapPoints(tutors: readonly Tutor[]): MapPoint[] {
  const points: MapPoint[] = [];

  for (const tutor of tutors) {
    const subjectSlugs = Array.from(new Set(tutor.subjects.map((item) => item.subject.slug)));
    const subjectNames = Array.from(new Set(tutor.subjects.map((item) => item.subject.nameEn)));
    const levelSlugs = Array.from(new Set(tutor.subjects.map((item) => item.level.slug)));

    for (const location of tutor.locations) {
      const position =
        location.venue ??
        offsetFromTownCentre(
          location.town.lat,
          location.town.lng,
          `${tutor.id}:${location.town.id}`,
        );

      points.push({
        id: `${tutor.id}:${location.town.id}`,
        tutorSlug: tutor.slug,
        name: tutor.displayName,
        headline: tutor.headline,
        townName: location.town.nameEn,
        subjectSlugs,
        subjectNames,
        levelSlugs,
        mediums: tutor.mediums,
        online: tutor.classTypes.includes("online"),
        lat: Number(position.lat.toFixed(5)),
        lng: Number(position.lng.toFixed(5)),
      });
    }
  }
  return points;
}
