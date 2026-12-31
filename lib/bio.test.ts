import { describe, expect, it } from "vitest";
import { BIO_ANSWER_MAX, BIO_MAX, BIO_QUESTIONS, composeBio } from "./bio";

describe("composeBio", () => {
  it("makes a paragraph of each answer and adds missing full stops", () => {
    expect(composeBio([" I teach Physics ", "Small groups!", "Ten years (Kandy)"])).toBe(
      "I teach Physics.\n\nSmall groups!\n\nTen years (Kandy).",
    );
  });

  it("skips empty answers", () => {
    expect(composeBio(["", "  ", "Notes every week."])).toBe("Notes every week.");
    expect(composeBio(["", "", ""])).toBe("");
  });

  it("handles Sinhala and Tamil, which can end in a vowel sign", () => {
    expect(composeBio(["මම ගණිතය උගන්වමි", "நான் கணிதம் கற்பிக்கிறேன்"])).toBe(
      "මම ගණිතය උගන්වමි.\n\nநான் கணிதம் கற்பிக்கிறேன்.",
    );
  });

  it("never goes over the bio limit", () => {
    const longest = BIO_QUESTIONS.map(() => "x".repeat(BIO_ANSWER_MAX));
    expect(composeBio(longest).length).toBeLessThanOrEqual(BIO_MAX);
  });
});
