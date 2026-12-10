import { describe, expect, it } from "vitest";
import { normalizeSearchQuery } from "./search-demand";

describe("normalizeSearchQuery", () => {
  it("lowercases and collapses spaces", () => {
    expect(normalizeSearchQuery("  A/L   Physics  Kandy ")).toBe("a/l physics kandy");
  });

  it("caps the length at 100 characters", () => {
    expect(normalizeSearchQuery("x".repeat(150))).toHaveLength(100);
  });
});
