import Link from "next/link";
import { setReviewStatus } from "@/app/(account)/admin/actions";
import { Button } from "@/components/ui/button";
import { REVIEWER_RELATION_LABELS, starString } from "@/lib/reviews";
import type { ReviewerRelation } from "@/lib/data/types";

export type AdminReviewRow = {
  id: string;
  tutor_id: string;
  reviewer_name: string;
  reviewer_relation: ReviewerRelation;
  rating: number;
  body: string;
  reviewer_contact: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  tutors?: { display_name: string; slug: string } | null;
};

/** Reviews with approve / reject / unpublish buttons. Plain forms posting to Server Actions. */
export function ReviewModeration({
  reviews,
  back,
  showTutor = false,
}: {
  reviews: AdminReviewRow[];
  back: string;
  showTutor?: boolean;
}) {
  if (reviews.length === 0) {
    return <p className="text-sm text-muted-foreground">No reviews.</p>;
  }
  return (
    <ul className="flex flex-col divide-y">
      {reviews.map((review) => (
        <li key={review.id} className="flex flex-col gap-1.5 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="tracking-wider text-amber-500" aria-label={`${review.rating} stars`}>
              {starString(review.rating)}
            </span>
            <span className="font-medium">{review.reviewer_name}</span>
            <span className="text-xs text-muted-foreground">
              {REVIEWER_RELATION_LABELS[review.reviewer_relation]} · {review.status} ·{" "}
              {new Date(review.created_at).toLocaleString("en-LK")}
            </span>
          </div>
          {showTutor && review.tutors && (
            <p className="text-xs">
              For{" "}
              <Link href={`/admin/tutors/${review.tutor_id}`} className="font-medium underline">
                {review.tutors.display_name}
              </Link>
            </p>
          )}
          <p className="whitespace-pre-line">{review.body}</p>
          <p className="text-xs text-muted-foreground">
            Reviewer contact (private): {review.reviewer_contact || "–"}
          </p>
          <div className="flex flex-wrap gap-2">
            {review.status !== "approved" && (
              <StatusForm id={review.id} status="approved" back={back} label="Approve" />
            )}
            {review.status !== "rejected" && (
              <StatusForm
                id={review.id}
                status="rejected"
                back={back}
                label={review.status === "approved" ? "Unpublish" : "Reject"}
                variant="outline"
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function StatusForm({
  id,
  status,
  back,
  label,
  variant,
}: {
  id: string;
  status: string;
  back: string;
  label: string;
  variant?: "outline";
}) {
  return (
    <form action={setReviewStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="back" value={back} />
      <Button type="submit" size="sm" variant={variant}>
        {label}
      </Button>
    </form>
  );
}
