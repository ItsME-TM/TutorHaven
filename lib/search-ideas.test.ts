import { describe, expect, it } from "vitest";
import { matchesSearch, resolveTutor, searchTokens } from "@/lib/data/resolve";
import { loadTaxonomy, loadTutorRecords } from "@/lib/data/source";
import { buildSearchIdeas, MAX_SEARCH_IDEAS } from "./search-ideas";

const tutors = loadTutorRecords()
  .filter((record) => record.status === "live")
  .map((record) => resolveTutor(record, loadTaxonomy()));

describe("buildSearchIdeas", () => {
  const ideas = buildSearchIdeas(tutors);

  it("offers subjects, towns and subject + town pairs without repeats", () => {
    expect(ideas).toContain("Physics");
    expect(ideas).toContain("Jaffna");
    expect(ideas).toContain("Physics in Jaffna");
    expect(new Set(ideas).size).toBe(ideas.length);
    expect(ideas.length).toBeLessThanOrEqual(MAX_SEARCH_IDEAS);
  });

  it("only offers searches that find a tutor", () => {
    for (const idea of ideas) {
      const tokens = searchTokens(idea);
      expect(
        tutors.some((tutor) => matchesSearch(tutor, tokens)),
        idea,
      ).toBe(true);
    }
  });
});
