import Link from "next/link";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { FaqSection } from "@/components/faq-section";
import {
  FilteredListing,
  FilteredListingSkeleton,
  type QueryPromise,
} from "@/components/filtered-listing";
import { JsonLd } from "@/components/json-ld";
import { TutorList } from "@/components/tutor-list";
import type { Level, Tutor } from "@/lib/data/types";
import { feeStats } from "@/lib/seo/fees";
import { type BreadcrumbItem, collectionPageSchema } from "@/lib/seo/json-ld";
import { feeSentence, landingDataLine, landingFaqs, landingIntro } from "@/lib/seo/landing-content";
import { CHIP, REVEAL } from "@/lib/ui-classes";

export type LinkItem = { label: string; href: string; note?: string };

type LandingPageProps = {
  breadcrumbs: BreadcrumbItem[];
  heading: string;
  /** Sinhala / Tamil names shown under the heading. */
  subheading?: React.ReactNode;
  topic: string;
  place: string;
  tutors: Tutor[];
  /** The page's own clean URL; filters submit back to it. */
  basePath: string;
  /** When given, a filter bar is shown and the list follows the query string. */
  filters?: { searchParams: QueryPromise; levels: Level[] };
  /** Custom layout for the unfiltered results (e.g. grouped by district). */
  renderTutors?: (tutors: Tutor[]) => React.ReactNode;
  /** Extra content between the list and the link groups (e.g. a mini map). */
  children?: React.ReactNode;
  linkGroups?: { title: string; links: LinkItem[] }[];
  /** Tutors close to this place who are not on the page (shown when the page is short). */
  nearby?: { title: string; tutors: Tutor[] };
};

/** Shared template for subject, subject + town, level, online, town and district pages. */
export function LandingPage(props: LandingPageProps) {
  const { breadcrumbs, heading, subheading, topic, place, tutors, basePath, filters } = props;
  const { renderTutors, children, linkGroups = [], nearby } = props;
  const faqs = landingFaqs(topic, place, tutors);
  const fees = feeStats(tutors);
  const intro = landingIntro(topic, place);

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <JsonLd
        data={collectionPageSchema({ name: heading, path: basePath, description: intro, tutors })}
      />
      <Breadcrumbs items={breadcrumbs} />

      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-balance md:text-3xl">{heading}</h1>
        {subheading && <p className="text-muted-foreground">{subheading}</p>}
        <p
          className={`w-fit rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary ${REVEAL}`}
        >
          {landingDataLine(tutors)}
        </p>
      </header>

      {filters ? (
        <Suspense fallback={<FilteredListingSkeleton />}>
          <FilteredListing
            tutors={tutors}
            allLevels={filters.levels}
            basePath={basePath}
            searchParams={filters.searchParams}
            renderTutors={renderTutors}
          />
        </Suspense>
      ) : (
        (renderTutors?.(tutors) ?? <TutorList tutors={tutors} />)
      )}

      {nearby && nearby.tutors.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">{nearby.title}</h2>
          <TutorList tutors={nearby.tutors} />
        </section>
      )}

      {/* Below the tutors, so parents see people first; Google still reads it. */}
      <section className="flex max-w-3xl flex-col gap-2">
        <h2 className="text-xl font-semibold">
          About {topic} classes in {place}
        </h2>
        <p className="leading-relaxed">{intro}</p>
        {fees && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Typical fee: </span>
            {feeSentence(fees)}
          </p>
        )}
      </section>

      {children ? (
        // A mini map sits beside the links and FAQ instead of alone in a wide row.
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,260px)_1fr]">
          {children}
          <div className="flex flex-col gap-6">
            <LinkGroups groups={linkGroups} />
            <FaqSection faqs={faqs} />
          </div>
        </div>
      ) : (
        <>
          <LinkGroups groups={linkGroups} />
          <FaqSection faqs={faqs} />
        </>
      )}
    </div>
  );
}

function LinkGroups({ groups }: { groups: { title: string; links: LinkItem[] }[] }) {
  return groups
    .filter((group) => group.links.length > 0)
    .map((group) => (
      <section key={group.title} className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{group.title}</h2>
        <ul className="flex flex-wrap gap-2">
          {group.links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={CHIP}>
                {link.label}
                {link.note && <span className="text-muted-foreground">{link.note}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ));
}
