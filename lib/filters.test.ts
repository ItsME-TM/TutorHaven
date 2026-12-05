import { describe, expect, it } from "vitest";
import { resolveTutor } from "@/lib/data/resolve";
import { SAMPLE_TUTORS } from "@/lib/data/sample-tutors";
import { loadTaxonomy } from "@/lib/data/source";
import { applyListingFilters, hasActiveFilters, NO_FILTERS, parseListingFilters } from "./filters";

const taxonomy = loadTaxonomy();
const tutors = SAMPLE_TUTORS.filter((record) => record.status === "live").map((record) =>
  resolveTutor(record, taxonomy),
);

describe("parseListingFilters", () => {
  it("reads known values and ignores unknown ones", () => {
    expect(
      parseListingFilters(
        { level: "al", medium: "ta", type: "group", sort: "fee" },
        taxonomy.levels,
      ),
    ).toEqual({ levelSlug: "al", medium: "ta", classType: "group", sort: "fee" });

    expect(
      parseListingFilters(
        { level: "nope", medium: "xx", type: "party", sort: "random" },
        taxonomy.levels,
      ),
    ).toEqual(NO_FILTERS);

    expect(parseListingFilters({ level: ["ol", "al"] }, taxonomy.levels).levelSlug).toBe("ol");
  });

  it("keeps old ?online=1 links working", () => {
    expect(parseListingFilters({ online: "1" }, taxonomy.levels).classType).toBe("online");
  });

  it("knows when anything differs from the default view", () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...NO_FILTERS, classType: "online" })).toBe(true);
    expect(hasActiveFilters({ ...NO_FILTERS, sort: "newest" })).toBe(true);
  });
});

describe("applyListingFilters", () => {
  it("keeps only tutors that match every filter", () => {
    const filtered = applyListingFilters(tutors, {
      ...NO_FILTERS,
      levelSlug: "al",
      medium: "ta",
    });
    expect(filtered.length).toBeGreaterThan(0);
    for (const tutor of filtered) {
      expect(tutor.mediums).toContain("ta");
      expect(tutor.subjects.some((item) => item.level.slug === "al")).toBe(true);
    }
  });

  it("filters by class type", () => {
    const online = applyListingFilters(tutors, { ...NO_FILTERS, classType: "online" });
    expect(online.length).toBeGreaterThan(0);
    expect(online.every((tutor) => tutor.classTypes.includes("online"))).toBe(true);
  });

  it("sorts by lowest fee with fee-less tutors last, without changing the input", () => {
    const original = [...tutors];
    const sorted = applyListingFilters(tutors, { ...NO_FILTERS, sort: "fee" });
    const fees = sorted.map((tutor) => tutor.feeMinLkr ?? tutor.feeMaxLkr ?? Infinity);

    expect(fees).toEqual([...fees].sort((first, second) => first - second));
    expect(tutors).toEqual(original);
  });

  it("returns everything with no filters", () => {
    expect(applyListingFilters(tutors, NO_FILTERS)).toHaveLength(tutors.length);
  });
});
