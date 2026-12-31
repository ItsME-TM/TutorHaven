import { describe, expect, it } from "vitest";
import { completeness, missingForReview, type CompletenessInput } from "./completeness";

const EMPTY: CompletenessInput = {
  displayName: "",
  headline: "",
  bio: "",
  hasPhoto: false,
  subjectCount: 0,
  locationCount: 0,
  teachesOnline: false,
  phonePublic: "",
  mediumCount: 0,
  qualifications: "",
  feeMinLkr: null,
  timetable: "",
};

const FULL: CompletenessInput = {
  displayName: "Nimal Perera",
  headline: "A/L Combined Maths in Kandy",
  bio: "x".repeat(300),
  hasPhoto: true,
  subjectCount: 2,
  locationCount: 1,
  teachesOnline: false,
  phonePublic: "0771234567",
  mediumCount: 1,
  qualifications: "BSc (Hons) Mathematics",
  feeMinLkr: 2000,
  timetable: "",
};

describe("completeness", () => {
  it("is 0 with every tip for an empty profile", () => {
    const result = completeness(EMPTY);
    expect(result.score).toBe(0);
    expect(result.tips).toHaveLength(9);
  });

  it("is 100 with no tips for a full profile", () => {
    expect(completeness(FULL)).toEqual({ score: 100, tips: [] });
  });

  it("gives half the bio points for a short bio", () => {
    expect(completeness({ ...FULL, bio: "x".repeat(150) }).score).toBe(90);
  });

  it("counts online teaching instead of a town", () => {
    expect(completeness({ ...FULL, locationCount: 0, teachesOnline: true }).score).toBe(100);
  });
});

describe("missingForReview", () => {
  it("lists what blocks review", () => {
    expect(missingForReview(EMPTY).map((item) => item.what)).toEqual([
      "a headline",
      "at least one subject",
      "a town or online classes",
      "a phone number",
      "a bio of at least 300 characters",
    ]);
  });

  it("asks only for a bio after the one-page setup", () => {
    expect(missingForReview({ ...FULL, bio: "" })).toEqual([
      { field: "bio", what: "a bio of at least 300 characters", section: "about" },
    ]);
  });

  it("is empty for a full profile, photo optional", () => {
    expect(missingForReview({ ...FULL, hasPhoto: false })).toEqual([]);
  });
});
