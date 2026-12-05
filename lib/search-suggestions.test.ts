import { describe, expect, it } from "vitest";
import { loadTaxonomy } from "@/lib/data/source";
import { matchLandingTerms } from "./search-suggestions";

const taxonomy = loadTaxonomy();

describe("matchLandingTerms", () => {
  it("finds subject, town and grade in a typical query", () => {
    const match = matchLandingTerms("A/L physics Jaffna", taxonomy);
    expect(match.subject?.slug).toBe("physics");
    expect(match.town?.slug).toBe("jaffna");
    expect(match.level?.slug).toBe("al");
  });

  it("prefers the longer subject name", () => {
    expect(matchLandingTerms("combined maths kandy", taxonomy).subject?.slug).toBe(
      "combined-maths",
    );
    expect(matchLandingTerms("maths kandy", taxonomy).subject?.slug).toBe("maths");
  });

  it("matches Sinhala names", () => {
    expect(matchLandingTerms("ගණිතය", taxonomy).subject?.slug).toBe("maths");
  });

  it("returns nulls for a tutor name with no subject or town", () => {
    expect(matchLandingTerms("nimal perera", taxonomy)).toEqual({
      subject: null,
      town: null,
      level: null,
    });
  });
});
