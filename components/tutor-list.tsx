import { TutorCard, TutorCardSkeleton } from "@/components/tutor-card";
import type { Tutor } from "@/lib/data/types";
import { REVEAL, revealDelay } from "@/lib/ui-classes";

const LIST_GRID = "grid gap-3 md:grid-cols-2 xl:grid-cols-3";

export function TutorList({ tutors, emptyMessage }: { tutors: Tutor[]; emptyMessage?: string }) {
  if (tutors.length === 0) {
    return <p className="text-muted-foreground">{emptyMessage ?? "No tutors found."}</p>;
  }

  return (
    <ul className={LIST_GRID}>
      {tutors.map((tutor, index) => (
        <li key={tutor.id} className={REVEAL} style={revealDelay(index)}>
          <TutorCard tutor={tutor} />
        </li>
      ))}
    </ul>
  );
}

const DEFAULT_SKELETON_COUNT = 4;

export function TutorListSkeleton({ count = DEFAULT_SKELETON_COUNT }: { count?: number }) {
  return (
    <ul className={LIST_GRID} aria-busy aria-label="Loading tutors">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <TutorCardSkeleton />
        </li>
      ))}
    </ul>
  );
}
