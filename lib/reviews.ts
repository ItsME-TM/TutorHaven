import type { PublicReview, ReviewerRelation } from "@/lib/data/types";

/** Pure helpers for star ratings (unit tested). */

export type RatingSummary = { average: number; count: number };

export const REVIEWER_RELATION_LABELS: Record<ReviewerRelation, string> = {
  student: "Student",
  parent: "Parent",
};

/** Average rating rounded to one decimal, or null when there are no reviews. */
export function ratingSummary(reviews: Pick<PublicReview, "rating">[]): RatingSummary | null {
  if (reviews.length === 0) {
    return null;
  }
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return { average: Math.round((total / reviews.length) * 10) / 10, count: reviews.length };
}

/** "4.5 (2 reviews)" */
export function formatRating(summary: RatingSummary): string {
  const reviewsWord = summary.count === 1 ? "review" : "reviews";
  return `${summary.average.toFixed(1)} (${summary.count} ${reviewsWord})`;
}

/** Five characters of filled and empty stars, e.g. 4 -> "★★★★☆". */
export function starString(rating: number): string {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));
  return "★".repeat(filled) + "☆".repeat(5 - filled);
}
