import Link from "next/link";
import { Languages, MapPin } from "lucide-react";
import { TutorAvatar } from "@/components/tutor-avatar";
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

  return (
    <article className={cn("group relative flex h-full gap-4 p-4", GLASS_CARD, INTERACTIVE_CARD)}>
      <TutorAvatar name={tutor.displayName} photoUrl={tutor.photoUrl} size={56} />
      <div className="flex min-w-0 flex-col gap-1.5">
        <h3 className="leading-tight font-semibold transition-colors group-hover:text-primary">
          {/* The whole card is clickable through this link's ::after overlay. */}
          <Link href={tutorPath(tutor.slug)} className="after:absolute after:inset-0">
            {tutor.displayName}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{tutor.headline}</p>
        <p className="text-sm">{formatList(describeSubjects(tutor))}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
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
        </div>
      </div>
    </article>
  );
}

/** Same shape as TutorCard, shown while results load. */
export function TutorCardSkeleton() {
  return (
    <div className={cn("flex gap-4 p-4", GLASS_CARD)}>
      <Skeleton className="size-14 shrink-0 rounded-full" />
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
