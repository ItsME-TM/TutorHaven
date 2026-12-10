import type { Tutor } from "@/lib/data/types";

/** Fee summary for a set of tutors, built only from fees tutors entered themselves. */
export type FeeStats = {
  /** Tutors on the page who listed a fee. */
  count: number;
  /** Middle half of listed fees (25th to 75th percentile), rounded to LKR 100. */
  low: number;
  high: number;
  median: number;
};

/** Below this many tutors with fees, a "typical fee" would describe one tutor, not a market. */
export const MIN_TUTORS_FOR_FEE_STATS = 2;

/** One fee per tutor: the lower end of their range (what a parent pays at least). */
export function tutorFee(tutor: Pick<Tutor, "feeMinLkr" | "feeMaxLkr">): number | null {
  return tutor.feeMinLkr ?? tutor.feeMaxLkr;
}

function quantile(sorted: number[], q: number): number {
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function roundTo100(amount: number): number {
  return Math.round(amount / 100) * 100;
}

export function feeStats(
  tutors: readonly Pick<Tutor, "feeMinLkr" | "feeMaxLkr">[],
): FeeStats | null {
  const fees = tutors
    .map(tutorFee)
    .filter((fee): fee is number => fee !== null && fee > 0)
    .sort((first, second) => first - second);
  if (fees.length < MIN_TUTORS_FOR_FEE_STATS) {
    return null;
  }
  return {
    count: fees.length,
    low: roundTo100(quantile(fees, 0.25)),
    high: roundTo100(quantile(fees, 0.75)),
    median: roundTo100(quantile(fees, 0.5)),
  };
}
