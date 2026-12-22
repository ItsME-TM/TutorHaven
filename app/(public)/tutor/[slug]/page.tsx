import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ContactButtons } from "@/components/contact-buttons";
import { FaqSection } from "@/components/faq-section";
import { JsonLd } from "@/components/json-ld";
import { NativeNames } from "@/components/native-names";
import { TutorAvatar } from "@/components/tutor-avatar";
import { TutorList } from "@/components/tutor-list";
import { getLiveTutorBySlug, getLiveTutorSlugs, getRelatedTutors } from "@/lib/data";
import type { Tutor } from "@/lib/data/types";
import { Mail, PenLine, QrCode, Share2 } from "lucide-react";
import { ReviewList } from "@/components/review-list";
import { StarRating } from "@/components/star-rating";
import { VerifiedBadge } from "@/components/verified-badge";
import { showVerifiedBadge } from "@/lib/badges";
import { ratingSummary } from "@/lib/reviews";
import { buttonVariants } from "@/components/ui/button";
import {
  CLASS_TYPE_LABELS,
  formatFeeRange,
  formatList,
  formatMediums,
  whatsappShareHref,
} from "@/lib/format";
import {
  absoluteUrl,
  subjectPath,
  subjectTownPath,
  townPath,
  tutorMessagePath,
  tutorPath,
  tutorReportPath,
  tutorReviewPath,
  tutorSharePath,
} from "@/lib/routes";
import { isDatabaseConfigured } from "@/lib/db/env";
import { trackUrl } from "@/lib/tracking";
import { tutorSchema } from "@/lib/seo/json-ld";
import {
  mainSubject,
  tutorFaqs,
  tutorMetaDescription,
  tutorPageTitle,
  tutorSummary,
} from "@/lib/seo/tutor-content";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const RELATED_TUTOR_COUNT = 6;

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export async function generateMetadata({ params }: PageProps<"/tutor/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  if (!tutor) {
    return { title: "Tutor not found", robots: { index: false } };
  }

  const title = tutorPageTitle(tutor);
  const description = tutorMetaDescription(tutor);
  return {
    title,
    description,
    alternates: { canonical: tutorPath(tutor.slug) },
    openGraph: { title, description, url: tutorPath(tutor.slug), type: "profile" },
  };
}

export default async function TutorPage({ params }: PageProps<"/tutor/[slug]">) {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  if (!tutor) {
    notFound();
  }
  const relatedTutors = await getRelatedTutors(tutor.slug, RELATED_TUTOR_COUNT);

  const subject = mainSubject(tutor);
  const firstLocation = tutor.locations[0];
  const breadcrumbs = [{ name: "Home", path: "/" }];
  if (subject) {
    breadcrumbs.push({ name: `${subject.nameEn} tuition`, path: subjectPath(subject.slug) });
    if (firstLocation) {
      breadcrumbs.push({
        name: firstLocation.town.nameEn,
        path: subjectTownPath(subject.slug, firstLocation.town.slug),
      });
    }
  }
  breadcrumbs.push({ name: tutor.displayName, path: tutorPath(tutor.slug) });
  const rating = ratingSummary(tutor.reviews);
  const isVerified = showVerifiedBadge(tutor);

  return (
    <article className="flex flex-col gap-6 pb-20 md:pb-0">
      <JsonLd data={tutorSchema(tutor)} />
      <Breadcrumbs items={breadcrumbs} />

      {/* Phones: small photo beside the name, details full width below.
          Wider screens: bigger photo on the left, everything else beside it. */}
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 sm:items-start sm:gap-x-4">
        <TutorAvatar
          name={tutor.displayName}
          photoUrl={tutor.photoUrl}
          size={80}
          priority
          className="max-sm:size-14! max-sm:text-lg sm:row-span-4"
        />
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
          {tutor.displayName}
          {subject && (
            <span className="font-normal text-muted-foreground"> · {subject.nameEn} tutor</span>
          )}
        </h1>
        {(isVerified || rating) && (
          <p className={HEADER_DETAIL + " flex flex-wrap items-center gap-2 text-sm"}>
            {isVerified && <VerifiedBadge />}
            {rating && (
              <a href="#reviews" className="hover:underline">
                <StarRating summary={rating} />
              </a>
            )}
          </p>
        )}
        <p className={HEADER_DETAIL + " md:text-lg"}>{tutor.headline}</p>
        <p className={HEADER_DETAIL + " text-muted-foreground"}>{tutorSummary(tutor)}</p>
        <div className={HEADER_DETAIL + " flex flex-col gap-2"}>
          <ContactButtons tutor={tutor} />
          <Link
            href={tutorMessagePath(tutor.slug)}
            rel="nofollow"
            className={cn(buttonVariants({ variant: "outline" }), "h-10 w-full gap-1.5 sm:w-fit")}
          >
            <Mail aria-hidden />
            Send a message
          </Link>
        </div>
      </header>

      {/* Desktop: long reading on the left, quick facts in a side column that stays in view. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-6">
          <Section title={`About ${tutor.displayName}`}>
            <p className="leading-relaxed whitespace-pre-line">{tutor.bio}</p>
            {tutor.qualifications && (
              <p className="text-sm">
                <span className="font-medium">Qualifications: </span>
                {tutor.qualifications}
              </p>
            )}
          </Section>
          <Section title="Subjects and grades">
            <SubjectsTable tutor={tutor} />
          </Section>
          <ReviewsSection tutor={tutor} />
          <FaqSection faqs={tutorFaqs(tutor)} />
        </div>
        <aside className="flex flex-col gap-6 lg:sticky lg:top-20">
          <Section title="Fees and timetable">
            <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="font-medium">Fees</dt>
              <dd>{formatFeeRange(tutor.feeMinLkr, tutor.feeMaxLkr) ?? "Contact the tutor"}</dd>
              {tutor.classTypes.length > 0 && (
                <>
                  <dt className="font-medium">Class types</dt>
                  <dd>{formatList(tutor.classTypes.map((type) => CLASS_TYPE_LABELS[type]))}</dd>
                </>
              )}
              <dt className="font-medium">Medium</dt>
              <dd>{formatMediums(tutor.mediums)}</dd>
              {tutor.timetable && (
                <>
                  <dt className="font-medium">Timetable</dt>
                  <dd className="whitespace-pre-line">{tutor.timetable}</dd>
                </>
              )}
            </dl>
          </Section>
          <Section title="Class locations">
            <LocationsList tutor={tutor} />
          </Section>
        </aside>
      </div>

      {relatedTutors.length > 0 && subject && firstLocation && (
        <Section title={`Other ${subject.nameEn} tutors near ${firstLocation.district.nameEn}`}>
          <TutorList tutors={relatedTutors} />
        </Section>
      )}

      <ShareRow tutor={tutor} />

      <p className="text-sm text-muted-foreground">
        Something wrong with this profile?{" "}
        <a
          href={
            isDatabaseConfigured
              ? tutorReportPath(tutor.slug)
              : `mailto:${site.contactEmail}?subject=${encodeURIComponent(`Report profile: ${tutor.slug}`)}`
          }
          rel="nofollow"
          className="underline hover:text-foreground"
        >
          Report this profile
        </a>
      </p>

      {/* Counts a profile view without client JavaScript (see app/api/track). */}
      {isDatabaseConfigured && (
        // eslint-disable-next-line @next/next/no-img-element -- 1x1 tracking pixel
        <img
          src={trackUrl(tutor.slug, "view")}
          alt=""
          width={1}
          height={1}
          className="absolute size-px opacity-0"
        />
      )}
    </article>
  );
}

function ReviewsSection({ tutor }: { tutor: Tutor }) {
  const rating = ratingSummary(tutor.reviews);
  return (
    <section id="reviews" className="flex scroll-mt-20 flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold">Reviews</h2>
        {rating && <StarRating summary={rating} className="text-sm" />}
      </div>
      {tutor.reviews.length > 0 ? (
        <ReviewList reviews={tutor.reviews} />
      ) : (
        <p className="text-sm text-muted-foreground">
          No reviews yet. Studied with {tutor.displayName}? Your review helps other parents.
        </p>
      )}
      <Link
        href={tutorReviewPath(tutor.slug)}
        rel="nofollow"
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-fit gap-1.5")}
      >
        <PenLine aria-hidden />
        Write a review
      </Link>
    </section>
  );
}

/** Plain links, no JavaScript: WhatsApp share and the printable QR poster. */
function ShareRow({ tutor }: { tutor: Tutor }) {
  const shareText = `${tutor.displayName} – ${tutor.headline}
${absoluteUrl(tutorPath(tutor.slug))}`;
  return (
    <div className="flex flex-wrap items-center gap-2 border-t pt-4">
      <span className="mr-1 text-sm text-muted-foreground">Share this profile:</span>
      <a
        href={whatsappShareHref(shareText)}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
      >
        <Share2 aria-hidden />
        WhatsApp
      </a>
      <Link
        href={tutorSharePath(tutor.slug)}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
      >
        <QrCode aria-hidden />
        QR poster
      </Link>
    </div>
  );
}

/** Header lines under the name: full width on phones, beside the photo on wider screens. */
const HEADER_DETAIL = "col-span-2 sm:col-span-1 sm:col-start-2";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function SubjectsTable({ tutor }: { tutor: Tutor }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">
              Subject
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Grade / exam
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {tutor.subjects.map((item) => (
            <tr key={`${item.subject.id}-${item.level.id}`}>
              <td className="px-4 py-2">
                <Link href={subjectPath(item.subject.slug)} className="hover:underline">
                  {item.subject.nameEn}
                </Link>
                <NativeNames item={item.subject} className="block text-xs text-muted-foreground" />
              </td>
              <td className="px-4 py-2">{item.level.nameEn}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LocationsList({ tutor }: { tutor: Tutor }) {
  return (
    <ul className="flex flex-col gap-2">
      {tutor.locations.map((item) => (
        <li key={item.town.id} className="rounded-xl border px-3 py-2 text-sm">
          <Link href={townPath(item.town.slug)} className="font-medium hover:underline">
            {item.town.nameEn}
          </Link>
          <NativeNames item={item.town} className="ml-2 text-muted-foreground" />
          <span className="block text-muted-foreground">
            {item.district.nameEn} District
            {item.venueName && ` · ${item.venueName}`}
            {item.addressLine && ` · ${item.addressLine}`}
            {item.isHomeVisit && " · Home visits in this area"}
          </span>
        </li>
      ))}
      {tutor.classTypes.includes("online") && (
        <li className="rounded-xl border px-3 py-2 text-sm">
          <span className="font-medium">Online</span>
          <span className="block text-muted-foreground">
            Live classes for students anywhere in Sri Lanka
          </span>
        </li>
      )}
    </ul>
  );
}
