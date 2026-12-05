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
import { QrCode, Share2 } from "lucide-react";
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
  tutorPath,
  tutorSharePath,
} from "@/lib/routes";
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
  return slugs.map((slug) => ({ slug }));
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

  return (
    <article className="flex flex-col gap-8 pb-20 md:pb-0">
      <JsonLd data={tutorSchema(tutor)} />
      <Breadcrumbs items={breadcrumbs} />

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <TutorAvatar name={tutor.displayName} photoUrl={tutor.photoUrl} size={96} priority />
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            {tutor.displayName}
            {subject && (
              <span className="font-normal text-muted-foreground"> · {subject.nameEn} tutor</span>
            )}
          </h1>
          <p className="text-lg">{tutor.headline}</p>
          <p className="text-muted-foreground">{tutorSummary(tutor)}</p>
          <ContactButtons tutor={tutor} />
        </div>
      </header>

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

      <Section title="Class locations">
        <LocationsList tutor={tutor} />
      </Section>

      <Section title="Fees and timetable">
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
          <dt className="font-medium">Fees</dt>
          <dd>{formatFeeRange(tutor.feeMinLkr, tutor.feeMaxLkr) ?? "Contact the tutor"}</dd>
          <dt className="font-medium">Class types</dt>
          <dd>{formatList(tutor.classTypes.map((type) => CLASS_TYPE_LABELS[type]))}</dd>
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

      <FaqSection faqs={tutorFaqs(tutor)} />

      {relatedTutors.length > 0 && subject && firstLocation && (
        <Section title={`Other ${subject.nameEn} tutors near ${firstLocation.district.nameEn}`}>
          <TutorList tutors={relatedTutors} />
        </Section>
      )}

      <ShareRow tutor={tutor} />

      <p className="text-sm text-muted-foreground">
        Something wrong with this profile?{" "}
        <a
          href={`mailto:${site.contactEmail}?subject=${encodeURIComponent(`Report profile: ${tutor.slug}`)}`}
          className="underline hover:text-foreground"
        >
          Report this profile
        </a>
      </p>
    </article>
  );
}

/** Plain links, no JavaScript: WhatsApp share and the printable QR poster. */
function ShareRow({ tutor }: { tutor: Tutor }) {
  const shareText = `${tutor.displayName} – ${tutor.headline}
${absoluteUrl(tutorPath(tutor.slug))}`;
  return (
    <div className="flex flex-wrap items-center gap-2 border-t pt-6">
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
        <li key={item.town.id} className="rounded-xl border px-4 py-3 text-sm">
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
        <li className="rounded-xl border px-4 py-3 text-sm">
          <span className="font-medium">Online</span>
          <span className="block text-muted-foreground">
            Live classes for students anywhere in Sri Lanka
          </span>
        </li>
      )}
    </ul>
  );
}
