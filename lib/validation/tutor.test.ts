import { describe, expect, it } from "vitest";
import {
  aboutSchema,
  classesSchema,
  contactSchema,
  faqsSchema,
  normalizeSriLankaPhone,
  photoPathSchema,
  reportSchema,
  setupSchema,
  subjectsSchema,
} from "./tutor";

const ABOUT = {
  displayName: "Nimal Perera",
  headline: "A/L Combined Maths classes",
  slug: "nimal-perera",
  yearsExperience: "12",
  qualifications: "",
};

const CONTACT = {
  phonePublic: "077 123 4567",
  whatsapp: "",
  facebookUrl: "facebook.com/nimalmaths",
  youtubeUrl: "",
};

describe("normalizeSriLankaPhone", () => {
  it.each([
    ["0771234567", "0771234567"],
    ["077 123 4567", "0771234567"],
    ["+94 77 123 4567", "0771234567"],
    ["94771234567", "0771234567"],
  ])("%s -> %s", (input, expected) => {
    expect(normalizeSriLankaPhone(input)).toBe(expected);
  });

  it("rejects numbers that are not Sri Lankan", () => {
    expect(normalizeSriLankaPhone("12345")).toBeNull();
    expect(normalizeSriLankaPhone("+44 20 7946 0958")).toBeNull();
  });
});

describe("aboutSchema", () => {
  it("parses a valid form", () => {
    expect(aboutSchema.parse(ABOUT).yearsExperience).toBe(12);
  });

  it("rejects bad and reserved slugs", () => {
    expect(aboutSchema.safeParse({ ...ABOUT, slug: "Nimal Perera" }).success).toBe(false);
    expect(aboutSchema.safeParse({ ...ABOUT, slug: "placeholder" }).success).toBe(false);
  });
});

describe("contactSchema", () => {
  it("parses and normalizes a valid form", () => {
    const result = contactSchema.parse(CONTACT);
    expect(result.phonePublic).toBe("0771234567");
    expect(result.whatsapp).toBeNull();
    expect(result.facebookUrl).toBe("https://facebook.com/nimalmaths");
  });

  it("rejects a bad phone and link, and needs a phone", () => {
    const result = contactSchema.safeParse({
      ...CONTACT,
      phonePublic: "123",
      youtubeUrl: "https://evil.example/x",
    });
    expect(result.error?.issues).toHaveLength(2);
    expect(contactSchema.safeParse({ ...CONTACT, phonePublic: "" }).success).toBe(false);
  });
});

describe("subjectsSchema", () => {
  it("needs at least one pair", () => {
    expect(subjectsSchema.safeParse({ pairs: [] }).success).toBe(false);
    expect(subjectsSchema.safeParse({ pairs: [{ subjectId: 1, levelId: 4 }] }).success).toBe(true);
  });
});

describe("classesSchema", () => {
  const base = {
    mediums: ["si"],
    classTypes: ["group"],
    feeMinLkr: "2,000",
    feeMaxLkr: "3000",
    timetable: "",
    locations: [
      {
        townId: 20,
        venueName: "",
        addressLine: "",
        isHomeVisit: false,
        showExactLocation: false,
        venueLat: null,
        venueLng: null,
      },
    ],
  };

  it("parses fees with commas and empty optional text as null", () => {
    const result = classesSchema.parse(base);
    expect(result.feeMinLkr).toBe(2000);
    expect(result.locations[0].venueName).toBeNull();
  });

  it("rejects a max fee below the min", () => {
    expect(classesSchema.safeParse({ ...base, feeMaxLkr: "1000" }).success).toBe(false);
  });

  it("needs a town unless the tutor teaches online", () => {
    expect(classesSchema.safeParse({ ...base, locations: [] }).success).toBe(false);
    expect(
      classesSchema.safeParse({ ...base, classTypes: ["online"], locations: [] }).success,
    ).toBe(true);
  });

  it("rejects a venue pin outside Sri Lanka or with only one coordinate", () => {
    const location = base.locations[0];
    expect(
      classesSchema.safeParse({
        ...base,
        locations: [{ ...location, venueLat: 51.5, venueLng: 0 }],
      }).success,
    ).toBe(false);
    expect(
      classesSchema.safeParse({ ...base, locations: [{ ...location, venueLat: 7.29 }] }).success,
    ).toBe(false);
  });
});

describe("photoPathSchema", () => {
  it("only accepts the tutor folder layout", () => {
    expect(
      photoPathSchema.safeParse(
        "tutors/00000000-0000-4000-8000-000000000001/avatar-1712345678.webp",
      ).success,
    ).toBe(true);
    expect(photoPathSchema.safeParse("tutors/../x.webp").success).toBe(false);
  });
});

describe("reportSchema", () => {
  it("accepts a known reason only", () => {
    expect(
      reportSchema.safeParse({ reason: "spam", details: "", reporterContact: "" }).success,
    ).toBe(true);
    expect(
      reportSchema.safeParse({ reason: "nope", details: "", reporterContact: "" }).success,
    ).toBe(false);
  });
});

describe("faqsSchema", () => {
  it("drops empty rows and trims text", () => {
    const result = faqsSchema.parse({
      faqs: [
        { question: "  Do you give notes?  ", answer: "Yes, printed notes every week." },
        { question: "", answer: "" },
      ],
    });
    expect(result.faqs).toEqual([
      { question: "Do you give notes?", answer: "Yes, printed notes every week." },
    ]);
  });

  it("rejects a question without an answer", () => {
    expect(
      faqsSchema.safeParse({ faqs: [{ question: "Do you give notes?", answer: "" }] }).success,
    ).toBe(false);
  });

  it("allows at most six questions", () => {
    const faq = { question: "Do you give notes?", answer: "Yes, every week." };
    expect(faqsSchema.safeParse({ faqs: Array(7).fill(faq) }).success).toBe(false);
  });
});

describe("setupSchema", () => {
  const valid = {
    displayName: "Nimal Perera",
    phonePublic: "077 123 4567",
    phoneIsWhatsapp: true,
    pairs: [{ subjectId: 1, levelId: 4 }],
    mediums: ["si"],
    townId: 3,
    online: false,
  };

  it("accepts the few fields a new tutor fills in", () => {
    expect(setupSchema.parse(valid).phonePublic).toBe("0771234567");
  });

  it("needs a phone number, and a town or online classes", () => {
    expect(setupSchema.safeParse({ ...valid, phonePublic: "" }).success).toBe(false);
    expect(setupSchema.safeParse({ ...valid, townId: null }).success).toBe(false);
    expect(setupSchema.safeParse({ ...valid, townId: null, online: true }).success).toBe(true);
  });
});
