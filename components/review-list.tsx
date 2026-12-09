import type { PublicReview } from "@/lib/data/types";
import { REVIEWER_RELATION_LABELS, starString } from "@/lib/reviews";

const dateFormatter = new Intl.DateTimeFormat("en-LK", { month: "long", year: "numeric" });

/** Approved reviews on a tutor profile. */
export function ReviewList({ reviews }: { reviews: PublicReview[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {reviews.map((review) => (
        <li key={review.id} className="flex flex-col gap-1 rounded-xl border px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span
              className="tracking-wider text-amber-500"
              aria-label={`${review.rating} out of 5 stars`}
            >
              {starString(review.rating)}
            </span>
            <span className="font-medium">{review.reviewerName}</span>
            <span className="text-xs text-muted-foreground">
              {REVIEWER_RELATION_LABELS[review.reviewerRelation]} ·{" "}
              {dateFormatter.format(new Date(review.createdAt))}
            </span>
          </div>
          <p className="leading-relaxed whitespace-pre-line">{review.body}</p>
        </li>
      ))}
    </ul>
  );
}
