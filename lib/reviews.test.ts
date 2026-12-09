import { describe, expect, it } from "vitest";
import { formatRating, ratingSummary, starString } from "./reviews";

describe("ratingSummary", () => {
  it("is null without reviews", () => {
    expect(ratingSummary([])).toBeNull();
  });

  it("averages to one decimal", () => {
    expect(ratingSummary([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toEqual({
      average: 4.3,
      count: 3,
    });
  });
});

describe("formatRating", () => {
  it("uses singular and plural", () => {
    expect(formatRating({ average: 5, count: 1 })).toBe("5.0 (1 review)");
    expect(formatRating({ average: 4.5, count: 2 })).toBe("4.5 (2 reviews)");
  });
});

describe("starString", () => {
  it("draws five stars and clamps", () => {
    expect(starString(4)).toBe("★★★★☆");
    expect(starString(9)).toBe("★★★★★");
    expect(starString(0)).toBe("☆☆☆☆☆");
  });
});
