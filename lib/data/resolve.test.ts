import { describe, expect, it } from "vitest";
import {
  compareForListing,
  matchesFilter,
  matchesSearch,
  resolveTutor,
  searchTokens,
} from "./resolve";
import { SAMPLE_TUTORS } from "./sample-tutors";
import type { Taxonomy } from "./source";
import type { TutorRecord } from "./types";

const TAXONOMY: Taxonomy = {
  districts: [
    {
      id: 4,
      slug: "kandy",
      nameEn: "Kandy",
      nameSi: "මහනුවර",
      nameTa: "கண்டி",
      province: "Central",
      lat: 7.3,
      lng: 80.7,
    },
  ],
  towns: [
    {
      id: 20,
      districtId: 4,
      slug: "kandy",
      nameEn: "Kandy",
      nameSi: "මහනුවර",
      nameTa: "கண்டி",
      lat: 7.29,
      lng: 80.63,
    },
  ],
  subjects: [
    {
      id: 1,
      slug: "maths",
      nameEn: "Mathematics",
      nameSi: "ගණිතය",
      nameTa: "கணிதம்",
      category: "mathematics",
    },
  ],
  levels: [
    { id: 4, slug: "ol", nameEn: "O/L", nameSi: "සාමාන්‍ය පෙළ", nameTa: "சாதாரண தரம்", sort: 40 },
  ],
};

function makeRecord(overrides: Partial<TutorRecord> = {}): TutorRecord {
  return {
    ...SAMPLE_TUTORS[0],
    subjects: [{ subjectId: 1, levelId: 4 }],
    locations: [
      {
        townId: 20,
        venueName: null,
        addressLine: "12 Temple Road",
        isHomeVisit: false,
        showExactLocation: false,
        venueLat: null,
        venueLng: null,
      },
    ],
    ...overrides,
  };
}

describe("resolveTutor", () => {
  it("hides the address unless the tutor chose to show it", () => {
    const hidden = resolveTutor(makeRecord(), TAXONOMY);
    expect(hidden.locations[0].addressLine).toBeNull();

    const shownRecord = makeRecord();
    shownRecord.locations[0] = { ...shownRecord.locations[0], showExactLocation: true };
    expect(resolveTutor(shownRecord, TAXONOMY).locations[0].addressLine).toBe("12 Temple Road");
  });

  it("resolves subject, level, town and district names", () => {
    const tutor = resolveTutor(makeRecord(), TAXONOMY);
    expect(tutor.subjects[0].subject.nameEn).toBe("Mathematics");
    expect(tutor.subjects[0].level.nameEn).toBe("O/L");
    expect(tutor.locations[0].district.nameEn).toBe("Kandy");
    expect(tutor).not.toHaveProperty("status");
  });
});

describe("matchesFilter", () => {
  const tutor = resolveTutor(makeRecord(), TAXONOMY);

  it("matches subject, level and place together", () => {
    expect(matchesFilter(tutor, {})).toBe(true);
    expect(matchesFilter(tutor, { subjectId: 1, townId: 20 })).toBe(true);
    expect(matchesFilter(tutor, { subjectId: 1, levelId: 5 })).toBe(false);
    expect(matchesFilter(tutor, { districtId: 99 })).toBe(false);
  });
});

describe("search", () => {
  const tutor = resolveTutor(makeRecord(), TAXONOMY);

  it("ignores filler words like tuition and classes", () => {
    expect(searchTokens("Maths tuition classes in Kandy")).toEqual(["maths", "kandy"]);
  });

  it("matches English and native-script names", () => {
    expect(matchesSearch(tutor, searchTokens("maths kandy"))).toBe(true);
    expect(matchesSearch(tutor, searchTokens("ගණිතය"))).toBe(true);
    expect(matchesSearch(tutor, searchTokens("physics"))).toBe(false);
    expect(matchesSearch(tutor, [])).toBe(false);
  });
});

describe("compareForListing", () => {
  it("puts more complete profiles first, then newer ones", () => {
    const base = resolveTutor(makeRecord(), TAXONOMY);
    const complete = { ...base, slug: "a", completeness: 90, publishedAt: "2026-01-01" };
    const newer = { ...base, slug: "b", completeness: 50, publishedAt: "2026-06-01" };
    const older = { ...base, slug: "c", completeness: 50, publishedAt: "2026-02-01" };
    const sorted = [older, newer, complete].sort(compareForListing).map((tutor) => tutor.slug);
    expect(sorted).toEqual(["a", "b", "c"]);
  });
});

describe("sample data", () => {
  it("never puts a home address in a sample tutor without opt-in", () => {
    for (const record of SAMPLE_TUTORS) {
      for (const item of record.locations) {
        if (!item.showExactLocation) {
          expect(item.addressLine).toBeNull();
        }
      }
    }
  });

  it("has unique slugs", () => {
    const slugs = SAMPLE_TUTORS.map((record) => record.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
