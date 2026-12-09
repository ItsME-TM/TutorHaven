import { distanceKm } from "@/lib/geo";
import type { Tutor } from "./types";

type Point = { lat: number; lng: number };

/** Distance from a point to the tutor's closest class town (Infinity for online-only tutors). */
export function closestDistanceKm(tutor: Tutor, from: Point): number {
  let best = Number.POSITIVE_INFINITY;
  for (const item of tutor.locations) {
    best = Math.min(best, distanceKm(from, item.town));
  }
  return best;
}

/**
 * Tutors with a class town within `radiusKm` of a point, closest first.
 * Uses town centres only, never a tutor's exact venue (privacy rule).
 */
export function tutorsNear(
  tutors: readonly Tutor[],
  from: Point,
  options: { radiusKm: number; limit: number; excludeIds?: Set<string> },
): { tutor: Tutor; distanceKm: number }[] {
  return tutors
    .filter((tutor) => !options.excludeIds?.has(tutor.id))
    .map((tutor) => ({ tutor, distanceKm: closestDistanceKm(tutor, from) }))
    .filter((entry) => entry.distanceKm <= options.radiusKm)
    .sort((first, second) => first.distanceKm - second.distanceKm)
    .slice(0, options.limit);
}
