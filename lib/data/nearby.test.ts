import { describe, expect, it } from "vitest";
import type { Tutor } from "./types";
import { closestDistanceKm, tutorsNear } from "./nearby";

const KANDY = { lat: 7.2906, lng: 80.6337 };
const PERADENIYA = { lat: 7.2599, lng: 80.5977 };
const COLOMBO = { lat: 6.9271, lng: 79.8612 };

function tutorAt(id: string, towns: { lat: number; lng: number }[]): Tutor {
  return {
    id,
    locations: towns.map((town) => ({ town })),
  } as unknown as Tutor;
}

describe("tutorsNear", () => {
  const tutors = [
    tutorAt("colombo", [COLOMBO]),
    tutorAt("peradeniya", [PERADENIYA]),
    tutorAt("online", []),
    tutorAt("kandy", [COLOMBO, KANDY]),
  ];

  it("returns tutors inside the radius, closest first", () => {
    const result = tutorsNear(tutors, KANDY, { radiusKm: 20, limit: 5 });
    expect(result.map((entry) => entry.tutor.id)).toEqual(["kandy", "peradeniya"]);
  });

  it("skips excluded tutors and respects the limit", () => {
    const result = tutorsNear(tutors, KANDY, {
      radiusKm: 200,
      limit: 1,
      excludeIds: new Set(["kandy"]),
    });
    expect(result.map((entry) => entry.tutor.id)).toEqual(["peradeniya"]);
  });

  it("treats online-only tutors as infinitely far", () => {
    expect(closestDistanceKm(tutors[2], KANDY)).toBe(Number.POSITIVE_INFINITY);
  });
});
