import { describe, expect, it } from "vitest";
import { tutorSchema } from "./json-ld";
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
  verifiedAt: null,
  reviews: [],
  faqs: [],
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

describe("tutor-written FAQs", () => {
  it("adds the tutor's own questions after the generated ones", () => {
    const faqs = tutorFaqs({
      ...TUTOR,
      faqs: [{ question: "Do you give notes?", answer: "Yes." }],
    });
    expect(faqs.at(-1)).toEqual({ question: "Do you give notes?", answer: "Yes." });
  });
});

describe("tutorSchema profile page", () => {
  it("wraps the tutor in a ProfilePage", () => {
    const [page] = tutorSchema(TUTOR);
    expect(page["@type"]).toBe("ProfilePage");
    expect(page.mainEntity).toMatchObject({ "@type": "Person", name: "Ayesha Fernando" });
  });
});

describe("tutorSchema reviews", () => {
  it("adds no rating without approved reviews", () => {
    expect(JSON.stringify(tutorSchema(TUTOR))).not.toContain("aggregateRating");
  });

  it("adds a Service with AggregateRating and the reviews", () => {
    const nodes = tutorSchema({
      ...TUTOR,
      reviews: [
        {
          id: "r1",
          reviewerName: "Kamal",
          reviewerRelation: "parent",
          rating: 5,
          body: "Great classes",
          createdAt: "2026-11-20T09:00:00Z",
        },
        {
          id: "r2",
          reviewerName: "Nila",
          reviewerRelation: "student",
          rating: 4,
          body: "Clear lessons",
          createdAt: "2026-11-10T09:00:00Z",
        },
      ],
    });
    const service = nodes.find((node) => node["@type"] === "Service");
    expect(service?.aggregateRating).toMatchObject({ ratingValue: 4.5, reviewCount: 2 });
    expect(service?.review).toHaveLength(2);
    expect(service?.provider).toEqual({
      "@id": "https://example.test/tutor/ayesha-fernando#person",
    });
  });
});
