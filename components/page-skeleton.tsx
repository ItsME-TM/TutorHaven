import { TutorListSkeleton } from "@/components/tutor-list";
import { Skeleton } from "@/components/ui/skeleton";

/** Full-page placeholder: breadcrumb, heading, intro and a few tutor cards. */
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy aria-label="Loading">
      <Skeleton className="h-4 w-48" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full max-w-2xl" />
        <Skeleton className="h-4 w-2/3 max-w-xl" />
      </div>
      <TutorListSkeleton />
    </div>
  );
}
