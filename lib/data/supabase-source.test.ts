import { describe, expect, it } from "vitest";
import { tutorRecordFromRows, type TutorLocationRow, type TutorRow } from "./supabase-source";

const ROW: TutorRow = {
  id: "t1",
  slug: "nimal",
  display_name: "Nimal",
  headline: "Maths",
  bio: "Bio",
  photo_path: null,
  years_experience: 5,
  qualifications: "",
  mediums: ["si"],
  class_types: ["group"],
  fee_min_lkr: null,
  fee_max_lkr: null,
  timetable: "",
  phone_public: "0771234567",
  whatsapp: null,
  facebook_url: null,
  youtube_url: null,
  status: "live",
  plan_code: "free",
  completeness: 80,
  published_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-02T00:00:00Z",
};

const location = (overrides: Partial<TutorLocationRow>): TutorLocationRow => ({
  tutor_id: "t1",
  town_id: 20,
  venue_name: null,
  address_line: "12 Secret Lane",
  is_home_visit: false,
  venue_lat: 7.29,
  venue_lng: 80.63,
  show_exact_location: false,
  sort: 0,
  ...overrides,
});

describe("tutorRecordFromRows", () => {
  it("maps columns and keeps only this tutor's children", () => {
    const record = tutorRecordFromRows(
      ROW,
      [
        { tutor_id: "t1", subject_id: 1, level_id: 4 },
        { tutor_id: "t2", subject_id: 2, level_id: 5 },
      ],
      [location({}), location({ tutor_id: "t2" })],
    );
    expect(record.displayName).toBe("Nimal");
    expect(record.subjects).toEqual([{ subjectId: 1, levelId: 4 }]);
    expect(record.locations).toHaveLength(1);
  });

  it("never passes on a private address or pin", () => {
    const record = tutorRecordFromRows(ROW, [], [location({})]);
    expect(record.locations[0].addressLine).toBeNull();
    expect(record.locations[0].venueLat).toBeNull();
  });

  it("keeps the venue when the tutor opted in, in sort order", () => {
    const record = tutorRecordFromRows(
      ROW,
      [],
      [location({ sort: 1, town_id: 21 }), location({ sort: 0, show_exact_location: true })],
    );
    expect(record.locations[0].addressLine).toBe("12 Secret Lane");
    expect(record.locations[0].venueLat).toBe(7.29);
    expect(record.locations[1].townId).toBe(21);
  });
});
