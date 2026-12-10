import { describe, expect, it } from "vitest";
import { feeStats, tutorFee } from "./fees";

const fee = (feeMinLkr: number | null, feeMaxLkr: number | null = null) => ({
  feeMinLkr,
  feeMaxLkr,
});

describe("tutorFee", () => {
  it("uses the lower end, or the only fee given", () => {
    expect(tutorFee(fee(1500, 3000))).toBe(1500);
    expect(tutorFee(fee(null, 2000))).toBe(2000);
    expect(tutorFee(fee(null))).toBeNull();
  });
});

describe("feeStats", () => {
  it("needs at least two tutors with fees", () => {
    expect(feeStats([fee(1500), fee(null)])).toBeNull();
  });

  it("returns the middle half and the median, rounded to 100", () => {
    expect(feeStats([fee(1000), fee(2000), fee(3000), fee(4000), fee(null)])).toEqual({
      count: 4,
      low: 1800,
      high: 3300,
      median: 2500,
    });
  });
});
