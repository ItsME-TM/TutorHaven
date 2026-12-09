import { describe, expect, it } from "vitest";
import { bioFlags, blockedWords, containsLink, containsPhoneNumber } from "./moderation";

describe("containsLink", () => {
  it("finds web links and bare domains", () => {
    expect(containsLink("see https://example.com now")).toBe(true);
    expect(containsLink("visit www.spam.lk")).toBe(true);
    expect(containsLink("cheap-notes.com has papers")).toBe(true);
  });

  it("ignores normal sentences, including A/L and O/L", () => {
    expect(containsLink("A/L Combined Maths. Classes on Saturday.")).toBe(false);
  });
});

describe("containsPhoneNumber", () => {
  it("finds Sri Lankan numbers in different formats", () => {
    expect(containsPhoneNumber("call 077 123 4567")).toBe(true);
    expect(containsPhoneNumber("+94-77-123-4567")).toBe(true);
    expect(containsPhoneNumber("Grade 5 in 2026")).toBe(false);
  });
});

describe("blockedWords", () => {
  it("is case-insensitive", () => {
    expect(blockedWords("100% PASS guaranteed")).toEqual(["100% pass"]);
  });
});

describe("bioFlags", () => {
  it("allows the tutor's own number but flags others", () => {
    expect(bioFlags("Call me on 077 123 4567", ["0771234567"])).toEqual([]);
    expect(bioFlags("Call 071 999 8888", ["0771234567"])).toEqual([
      "Bio contains a phone number that is not the tutor's own",
    ]);
  });

  it("flags links and blocked words", () => {
    expect(bioFlags("Exam paper leak at www.x.com")).toHaveLength(2);
  });
});
