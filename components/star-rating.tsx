import { Star } from "lucide-react";
import { formatRating, type RatingSummary } from "@/lib/reviews";
import { cn } from "@/lib/utils";

/** "★ 4.5 (2 reviews)" with an accessible label. Server-rendered, no JS. */
export function StarRating({ summary, className }: { summary: RatingSummary; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      aria-label={`Rated ${summary.average.toFixed(1)} out of 5 from ${summary.count} ${summary.count === 1 ? "review" : "reviews"}`}
    >
      <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden />
      <span aria-hidden>{formatRating(summary)}</span>
    </span>
  );
}
