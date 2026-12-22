import type { Metadata } from "next";
import { after } from "next/server";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { SearchForm } from "@/components/search-form";
import { SearchFallback } from "@/components/search-fallback";
import { TutorList } from "@/components/tutor-list";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  countLiveTutorsBySubject,
  countLiveTutorsByTown,
  getLevels,
  getSubjects,
  getSubjectTownLevelTriples,
  getSubjectTownPairs,
  getTowns,
  searchLiveTutors,
} from "@/lib/data";
import { subjectPath, subjectTownLevelPath, subjectTownPath, townPath } from "@/lib/routes";
import { recordSearch } from "@/lib/search-demand";
import { type LandingMatch, matchLandingTerms } from "@/lib/search-suggestions";
import { CHIP } from "@/lib/ui-classes";

const MAX_QUERY_LENGTH = 100;

type Suggestion = { label: string; href: string };

/**
 * Landing pages that fit the query, most specific first ("A/L Physics in Jaffna",
 * then "Physics in Jaffna", "Physics", "Jaffna"). Only pages that exist are offered.
 */
async function landingSuggestions(
  query: string,
): Promise<{ match: LandingMatch; suggestions: Suggestion[] }> {
  const [subjects, towns, levels, triples, pairs, subjectCounts, townCounts] = await Promise.all([
    getSubjects(),
    getTowns(),
    getLevels(),
    getSubjectTownLevelTriples(),
    getSubjectTownPairs(),
    countLiveTutorsBySubject(),
    countLiveTutorsByTown(),
  ]);
  const match = matchLandingTerms(query, { subjects, towns, levels });
  const { subject, town, level } = match;
  const suggestions: Suggestion[] = [];

  if (subject && town && level) {
    const exists = triples.some(
      (triple) =>
        triple.subject === subject.slug && triple.town === town.slug && triple.level === level.slug,
    );
    if (exists) {
      suggestions.push({
        label: `${level.nameEn} ${subject.nameEn} in ${town.nameEn}`,
        href: subjectTownLevelPath(subject.slug, town.slug, level.slug),
      });
    }
  }
  if (subject && town) {
    const exists = pairs.some((pair) => pair.subject === subject.slug && pair.town === town.slug);
    if (exists) {
      suggestions.push({
        label: `${subject.nameEn} tuition in ${town.nameEn}`,
        href: subjectTownPath(subject.slug, town.slug),
      });
    }
  }
  if (subject && subjectCounts.some((item) => item.slug === subject.slug)) {
    suggestions.push({ label: `${subject.nameEn} tuition`, href: subjectPath(subject.slug) });
  }
  if (town && townCounts.some((item) => item.slug === town.slug)) {
    suggestions.push({ label: `All classes in ${town.nameEn}`, href: townPath(town.slug) });
  }
  return { match, suggestions };
}

// Search result pages must not be indexed (plan: /search is noindex, follow).
export const metadata: Metadata = {
  title: "Search tutors",
  robots: { index: false, follow: true },
};

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Search tutors</h1>
      <Suspense fallback={<PageSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const rawQuery = Array.isArray(q) ? q[0] : q;
  const query = (rawQuery ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  if (!query) {
    return (
      <>
        <SearchForm className="max-w-xl" />
        <p className="text-muted-foreground">
          Type a subject, town or tutor name, for example &ldquo;A/L physics Jaffna&rdquo;.
        </p>
      </>
    );
  }

  const [tutors, { match, suggestions }] = await Promise.all([
    searchLiveTutors(query),
    landingSuggestions(query),
  ]);
  // Feeds the admin search demand report after the response is sent.
  after(() => recordSearch(query, tutors.length));
  return (
    <>
      <SearchForm defaultQuery={query} className="max-w-xl" />
      {suggestions.length > 0 && (
        <nav aria-label="Matching pages" className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">Browse pages for this search:</p>
          <ul className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <li key={suggestion.href}>
                <Link href={suggestion.href} className={CHIP}>
                  {suggestion.label}
                  <ArrowRight className="size-3.5 text-primary" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {tutors.length} {tutors.length === 1 ? "result" : "results"} for &ldquo;{query}&rdquo;
      </p>
      {tutors.length > 0 ? <TutorList tutors={tutors} /> : <SearchFallback match={match} />}
    </>
  );
}
