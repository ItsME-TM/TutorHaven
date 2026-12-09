import { describe, expect, it } from "vitest";
import { enquirySchema, invalidFields, reviewSchema, verificationSchema } from "./public-forms";

const ENQUIRY = {
  parentName: "Kamala",
  contactPhone: "077 123 4567",
  contactEmail: "",
  studentLevel: "Grade 10",
  message: "Is there space in the Saturday class?",
};

describe("enquirySchema", () => {
  it("accepts a phone-only message and normalises the number", () => {
    const parsed = enquirySchema.parse(ENQUIRY);
    expect(parsed.contactPhone).toBe("0771234567");
  });

  it("needs a phone or an email", () => {
    const result = enquirySchema.safeParse({ ...ENQUIRY, contactPhone: "" });
    expect(result.success).toBe(false);
    expect(result.error && invalidFields(result.error.issues)).toBe("contactPhone");
  });

  it("rejects links in the message", () => {
    const result = enquirySchema.safeParse({ ...ENQUIRY, message: "Buy notes at www.spam.lk" });
    expect(result.success).toBe(false);
    expect(result.error && invalidFields(result.error.issues)).toBe("message");
  });

  it("checks the email format", () => {
    expect(enquirySchema.safeParse({ ...ENQUIRY, contactEmail: "nope" }).success).toBe(false);
    expect(
      enquirySchema.parse({ ...ENQUIRY, contactPhone: "", contactEmail: "A@Example.com" })
        .contactEmail,
    ).toBe("a@example.com");
  });
});

const REVIEW = {
  reviewerName: "Sunil",
  reviewerRelation: "parent",
  rating: "5",
  body: "My son enjoys the classes and his marks went up.",
  reviewerContact: "0771234567",
  confirm: true,
};

describe("reviewSchema", () => {
  it("accepts a valid review and coerces the rating", () => {
    expect(reviewSchema.parse(REVIEW).rating).toBe(5);
  });

  it("rejects out-of-range ratings, a missing confirmation and rude words", () => {
    expect(reviewSchema.safeParse({ ...REVIEW, rating: "6" }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...REVIEW, rating: "" }).success).toBe(false);
    expect(reviewSchema.safeParse({ ...REVIEW, confirm: false }).success).toBe(false);
    expect(
      reviewSchema.safeParse({ ...REVIEW, body: "This class is shit and a waste of money." })
        .success,
    ).toBe(false);
  });
});

describe("verificationSchema", () => {
  const base = { docKind: "degree", note: "" };

  it("accepts PDFs and images up to 4 MB", () => {
    expect(
      verificationSchema.safeParse({ ...base, file: { size: 1000, type: "application/pdf" } })
        .success,
    ).toBe(true);
  });

  it("rejects empty, large and unsupported files", () => {
    for (const file of [
      { size: 0, type: "application/pdf" },
      { size: 5 * 1024 * 1024, type: "image/jpeg" },
      { size: 1000, type: "application/zip" },
    ]) {
      expect(verificationSchema.safeParse({ ...base, file }).success).toBe(false);
    }
  });
});
