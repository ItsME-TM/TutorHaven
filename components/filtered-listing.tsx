import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import { TutorList, TutorListSkeleton } from "@/components/tutor-list";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CLASS_TYPES, type ClassType, type Level, type Tutor } from "@/lib/data/types";
import {
  applyListingFilters,
  hasActiveFilters,
  type ListingFilters,
  parseListingFilters,
  SORT_LABELS,
  SORT_OPTIONS,
} from "@/lib/filters";
import { CLASS_TYPE_LABELS, MEDIUM_LABELS } from "@/lib/format";
import { GLASS_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export type QueryPromise = Promise<Record<string, string | string[] | undefined>>;

type FilteredListingProps = {
  tutors: Tutor[];
  allLevels: Level[];
  basePath: string;
  searchParams: QueryPromise;
  /** Custom layout for the results (e.g. grouped by district). Defaults to a card grid. */
  renderTutors?: (tutors: Tutor[]) => React.ReactNode;
};

/**
 * Filter bar + results. Reads the query string, so it must sit inside <Suspense>
 * (use FilteredListingSkeleton as the fallback). The page above it stays static.
 */
export async function FilteredListing(props: FilteredListingProps) {
  const { tutors, allLevels, basePath, searchParams, renderTutors } = props;
  const filters = parseListingFilters(await searchParams, allLevels);
  const results = applyListingFilters(tutors, filters);

  // Only offer levels that someone on this page actually teaches.
  const levelSlugsOnPage = new Set(
    tutors.flatMap((tutor) => tutor.subjects.map((item) => item.level.slug)),
  );
  const levels = allLevels.filter((level) => levelSlugsOnPage.has(level.slug));
  const classTypesOnPage = new Set(tutors.flatMap((tutor) => tutor.classTypes));
  const classTypes = CLASS_TYPES.filter((type) => classTypesOnPage.has(type));
  const filtering = hasActiveFilters(filters);

  return (
    <div className="flex flex-col gap-4">
      {/* Filtered views repeat the clean page: keep them out of Google (React hoists this to <head>). */}
      {filtering && <meta name="robots" content="noindex, follow" />}
      <FilterForm basePath={basePath} levels={levels} classTypes={classTypes} filters={filters} />
      {filtering && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Showing {results.length} of {tutors.length} tutors.{" "}
          <Link href={basePath} className="text-primary hover:underline">
            Clear filters
          </Link>
        </p>
      )}
      {results.length === 0 ? (
        <p className="text-muted-foreground">No tutors match these filters. Try removing one.</p>
      ) : renderTutors && !filtering ? (
        renderTutors(results)
      ) : (
        <TutorList tutors={results} />
      )}
    </div>
  );
}

const SELECT_CLASSES =
  "h-9 rounded-lg border border-input bg-background/60 px-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

type FilterFormProps = {
  basePath: string;
  levels: Level[];
  classTypes: ClassType[];
  filters: ListingFilters;
};

function FilterForm({ basePath, levels, classTypes, filters }: FilterFormProps) {
  return (
    // One button until it is opened; a native <details>, so no client JavaScript.
    <details className={cn("group w-fit max-w-full open:w-full", GLASS_CARD)}>
      <summary className="flex h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal className="size-4 text-primary" aria-hidden />
        Filter and sort
      </summary>
      <form
        action={basePath}
        method="get"
        aria-label="Filter tutors"
        className="flex flex-wrap items-end gap-3 px-4 pb-4"
      >
        {levels.length > 1 && (
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Grade / exam
            <select name="level" defaultValue={filters.levelSlug ?? ""} className={SELECT_CLASSES}>
              <option value="">Any</option>
              {levels.map((level) => (
                <option key={level.id} value={level.slug}>
                  {level.nameEn}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Medium
          <select name="medium" defaultValue={filters.medium ?? ""} className={SELECT_CLASSES}>
            <option value="">Any</option>
            {Object.entries(MEDIUM_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {classTypes.length > 1 && (
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Class type
            <select name="type" defaultValue={filters.classType ?? ""} className={SELECT_CLASSES}>
              <option value="">Any</option>
              {classTypes.map((type) => (
                <option key={type} value={type}>
                  {CLASS_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Sort by
          <select name="sort" defaultValue={filters.sort} className={SELECT_CLASSES}>
            {SORT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {SORT_LABELS[option]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={cn(buttonVariants({ size: "lg" }), "h-9")}>
          Apply
        </button>
        {hasActiveFilters(filters) && (
          <Link
            href={basePath}
            className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "h-9")}
          >
            <X aria-hidden />
            Clear
          </Link>
        )}
      </form>
    </details>
  );
}

export function FilteredListingSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-11 w-40 rounded-xl" />
      <TutorListSkeleton />
    </div>
  );
}
