import { describe, expect, it } from "vitest";
import { slugCandidates, suggestHeadline } from "./quick-setup";
import { isValidSlug } from "./slug";

describe("suggestHeadline", () => {
  it("names the grades, subject and place", () => {
    expect(
      suggestHeadline({ subject: "Physics", levels: ["O/L", "A/L"], town: "Jaffna", online: true }),
    ).toBe("O/L and A/L Physics classes in Jaffna and online");
  });

  it("works for online-only tutors", () => {
    expect(suggestHeadline({ subject: "ICT", levels: ["A/L"], town: null, online: true })).toBe(
      "A/L ICT classes online",
    );
  });

  it("drops the grades when they do not fit in 120 characters", () => {
    const levels = Array.from({ length: 8 }, (_, index) => `A long grade name ${index}`);
    expect(suggestHeadline({ subject: "Art", levels, town: "Galle", online: false })).toBe(
      "Art classes in Galle",
    );
  });
});

describe("slugCandidates", () => {
  it("starts with name, subject and town, then numbers", () => {
    expect(slugCandidates("Nimal Perera", "physics", "jaffna", 3)).toEqual([
      "nimal-perera-physics-jaffna",
      "nimal-perera-physics-jaffna-2",
      "nimal-perera-physics-jaffna-3",
    ]);
  });

  it("stays valid for long names and names in Sinhala", () => {
    for (const name of ["Very Long Name ".repeat(6), "නිමල් පෙරේරා"]) {
      const slugs = slugCandidates(name, "engineering-technology", null, 12);
      expect(slugs.every(isValidSlug)).toBe(true);
      expect(new Set(slugs).size).toBe(12);
    }
  });
});
