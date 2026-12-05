import { describe, expect, it } from "vitest";
import type { Tutor } from "@/lib/data/types";
import {
  describeSubjects,
  tutorFaqs,
  tutorMetaDescription,
  tutorPageTitle,
  tutorSummary,
} from "./tutor-content";

const DISTRICT = {
  id: 4,
  slug: "kandy",
  nameEn: "Kandy",
  nameSi: "",
  nameTa: "",
  province: "Central",
  lat: 7.3,
  lng: 80.7,
};
const TOWN = {
  id: 20,
  districtId: 4,
  slug: "kandy",
  nameEn: "Kandy",
  nameSi: "",
  nameTa: "",
  lat: 0,
  lng: 0,
};
const CHEMISTRY = {
  id: 5,
  slug: "chemistry",
  nameEn: "Chemistry",
  nameSi: "",
  nameTa: "",
  category: "science",
};
const AL = { id: 5, slug: "al", nameEn: "A/L", nameSi: "", nameTa: "", sort: 50 };
const LONDON_AL = {
  id: 7,
  slug: "london-al",
  nameEn: "London A Level",
  nameSi: "",
  nameTa: "",
  sort: 70,
};

const TUTOR: Tutor = {
  id: "1",
  slug: "ayesha-fernando",
  displayName: "Ayesha Fernando",
  headline: "A/L Chemistry",
  bio: "Bio",
  photoUrl: null,
  yearsExperience: 11,
  qualifications: "",
  mediums: ["si", "en"],
  classTypes: ["group", "online"],
  feeMinLkr: 3000,
  feeMaxLkr: 7000,
  timetable: "",
  phonePublic: "0770000009",
  whatsapp: null,
  facebookUrl: null,
  youtubeUrl: null,
  planCode: "free",
  completeness: 90,
  publishedAt: "2026-11-18T08:00:00Z",
  updatedAt: "2026-12-01T09:00:00Z",
  subjects: [
    { subject: CHEMISTRY, level: AL },
    { subject: CHEMISTRY, level: LONDON_AL },
  ],
  locations: [
    {
      town: TOWN,
      district: DISTRICT,
      venueName: null,
      addressLine: null,
      isHomeVisit: false,
      venue: null,
    },
  ],
};

describe("tutor content", () => {
  it("groups levels under each subject", () => {
    expect(describeSubjects(TUTOR)).toEqual(["Chemistry (A/L and London A Level)"]);
  });

  it("builds the page title from name, subject, town and level", () => {
    expect(tutorPageTitle(TUTOR)).toBe("Ayesha Fernando – Chemistry Tuition in Kandy | A/L");
  });

  it("keeps the meta description within 160 characters", () => {
    const description = tutorMetaDescription(TUTOR);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description).toContain("Ayesha Fernando teaches Chemistry");
  });

  it("writes a summary from structured data", () => {
    const summary = tutorSummary(TUTOR);
    expect(summary).toContain("Sinhala and English medium");
    expect(summary).toContain("11 years of teaching experience.");
    expect(summary).toContain("LKR 3,000 – 7,000");
  });

  it("answers the online question from class types", () => {
    const onlineFaq = tutorFaqs(TUTOR)[0];
    expect(onlineFaq.question).toBe("Does Ayesha offer online classes?");
    expect(onlineFaq.answer).toMatch(/^Yes\./);
  });
});
