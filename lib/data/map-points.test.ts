import { describe, expect, it } from "vitest";
import { distanceKm } from "@/lib/geo";
import { buildMapPoints, offsetFromTownCentre } from "./map-points";
import { resolveTutor } from "./resolve";
import { SAMPLE_TUTORS } from "./sample-tutors";
import { loadTaxonomy } from "./source";

describe("offsetFromTownCentre", () => {
  it("moves the pin 250–700 m and is stable for the same key", () => {
    const centre = { lat: 7.2906, lng: 80.6337 };
    const first = offsetFromTownCentre(centre.lat, centre.lng, "tutor-1:20");
    const again = offsetFromTownCentre(centre.lat, centre.lng, "tutor-1:20");
    const metres = distanceKm(centre, first) * 1000;

    expect(again).toEqual(first);
    expect(metres).toBeGreaterThanOrEqual(240);
    expect(metres).toBeLessThanOrEqual(710);
  });
});

describe("buildMapPoints (privacy)", () => {
  const taxonomy = loadTaxonomy();
  const records = SAMPLE_TUTORS.filter((record) => record.status === "live");
  const tutors = records.map((record) => resolveTutor(record, taxonomy));
  const points = buildMapPoints(tutors);

  it("uses the exact venue only when the tutor opted in, otherwise stays near the town centre", () => {
    for (const record of records) {
      for (const location of record.locations) {
        const point = points.find((entry) => entry.id === `${record.id}:${location.townId}`);
        const town = taxonomy.towns.find((entry) => entry.id === location.townId);
        expect(point).toBeDefined();
        expect(town).toBeDefined();
        if (!point || !town) continue;

        if (
          location.showExactLocation &&
          location.venueLat !== null &&
          location.venueLng !== null
        ) {
          expect(point.lat).toBeCloseTo(location.venueLat, 4);
          expect(point.lng).toBeCloseTo(location.venueLng, 4);
        } else {
          // Never more than ~1 km from the town centre, so it can never be a home address.
          expect(distanceKm(town, point)).toBeLessThan(1);
        }
      }
    }
  });

  it("gives online-only tutors no pin", () => {
    const onlineOnly = tutors.filter((tutor) => tutor.locations.length === 0);
    expect(onlineOnly.length).toBeGreaterThan(0);
    for (const tutor of onlineOnly) {
      expect(points.some((point) => point.tutorSlug === tutor.slug)).toBe(false);
    }
  });

  it("never puts an address in a pin", () => {
    for (const point of points) {
      expect(JSON.stringify(point)).not.toContain("Road");
    }
  });
});
