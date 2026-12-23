import { describe, expect, it } from "vitest";
import {
  forwardText,
  parentNudgeText,
  tutorCanReadInbox,
  tutorForwardNumber,
} from "./enquiry-forward";

describe("tutorCanReadInbox", () => {
  it("is true only when the account has an email", () => {
    expect(tutorCanReadInbox("tutor@example.com")).toBe(true);
    expect(tutorCanReadInbox("")).toBe(false);
    expect(tutorCanReadInbox("  ")).toBe(false);
    expect(tutorCanReadInbox(null)).toBe(false);
    expect(tutorCanReadInbox(undefined)).toBe(false);
  });
});

describe("tutorForwardNumber", () => {
  it("prefers WhatsApp, then the public phone", () => {
    expect(tutorForwardNumber("0771234567", "0112345678")).toBe("0771234567");
    expect(tutorForwardNumber(null, "0112345678")).toBe("0112345678");
    expect(tutorForwardNumber(" ", "")).toBe("");
    expect(tutorForwardNumber(null, null)).toBe("");
  });
});

describe("forwardText", () => {
  it("carries the whole message and every way to reply", () => {
    const text = forwardText("Ranith", "TutorHaven", {
      parentName: "Nimal",
      contactPhone: "0771234567",
      contactEmail: "nimal@example.com",
      studentLevel: "A/L 2027",
      message: "Do you have a Saturday group class?",
    });
    expect(text).toBe(
      [
        "Hi Ranith, a parent sent you a message on TutorHaven:",
        "",
        "Do you have a Saturday group class?",
        "",
        "From: Nimal",
        "Grade / exam: A/L 2027",
        "Phone: 0771234567",
        "Email: nimal@example.com",
        "",
        "Please reply to them directly.",
      ].join("\n"),
    );
  });

  it("leaves out empty details", () => {
    const text = forwardText("Ranith", "TutorHaven", {
      parentName: "Nimal",
      contactPhone: "0771234567",
      contactEmail: "",
      studentLevel: "",
      message: "Is there space in your class?",
    });
    expect(text).not.toContain("Email:");
    expect(text).not.toContain("Grade / exam:");
    expect(text).toContain("Phone: 0771234567");
  });
});

describe("parentNudgeText", () => {
  it("tells the tutor where to look", () => {
    expect(parentNudgeText("Ranith Fernando", "TutorHaven")).toBe(
      "Hi Ranith Fernando, I just sent you a message on TutorHaven about your classes.",
    );
  });
});
