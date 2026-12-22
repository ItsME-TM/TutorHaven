import Link from "next/link";
import { Languages, MapPin } from "lucide-react";
import { CardContactButtons } from "@/components/contact-buttons";
import { StarRating } from "@/components/star-rating";
import { TutorAvatar } from "@/components/tutor-avatar";
import { VerifiedBadge } from "@/components/verified-badge";
import { showVerifiedBadge } from "@/lib/badges";
import { ratingSummary } from "@/lib/reviews";
import { Skeleton } from "@/components/ui/skeleton";
import type { Tutor } from "@/lib/data/types";
import { formatFeeRange, formatList, formatMediums } from "@/lib/format";
import { tutorPath } from "@/lib/routes";
import { describeSubjects, teachesOnline, townNames } from "@/lib/seo/tutor-content";
import { GLASS_CARD, INTERACTIVE_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export function TutorCard({ tutor }: { tutor: Tutor }) {
  const fees = formatFeeRange(tutor.feeMinLkr, tutor.feeMaxLkr);
  const towns = townNames(tutor);
  const rating = ratingSummary(tutor.reviews);
  const isVerified = showVerifiedBadge(tutor);

  return (
    <article
      className={cn("group relative flex h-full flex-col p-3 sm:p-4", GLASS_CARD, INTERACTIVE_CARD)}
    >
      <div className="flex gap-3">
        <TutorAvatar name={tutor.displayName} photoUrl={tutor.photoUrl} size={48} />
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="leading-tight font-semibold transition-colors group-hover:text-primary">
            {/* The whole card is clickable through this link's ::after overlay. */}
            <Link href={tutorPath(tutor.slug)} className="after:absolute after:inset-0">
              {tutor.displayName}
            </Link>
            {isVerified && <VerifiedBadge compact className="ml-1.5 align-middle" />}
          </h3>
          <p className="line-clamp-2 text-sm text-muted-foreground">{tutor.headline}</p>
          <p className="text-sm">{formatList(describeSubjects(tutor))}</p>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            {towns.length > 0 && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden />
                {formatList(towns)}
                {teachesOnline(tutor) && " + online"}
              </span>
            )}
            {towns.length === 0 && teachesOnline(tutor) && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden />
                Online
              </span>
            )}
            <span className="flex items-center gap-1">
              <Languages className="size-3.5" aria-hidden />
              {formatMediums(tutor.mediums)}
            </span>
            {fees && <span className="text-primary/90">{fees}</span>}
            {rating && <StarRating summary={rating} />}
          </div>
        </div>
      </div>
      <CardContactButtons tutor={tutor} />
    </article>
  );
}

/** Same shape as TutorCard, shown while results load. */
export function TutorCardSkeleton() {
  return (
    <div className={cn("flex gap-3 p-3 sm:p-4", GLASS_CARD)}>
      <Skeleton className="size-12 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <div className="flex gap-3">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
}
