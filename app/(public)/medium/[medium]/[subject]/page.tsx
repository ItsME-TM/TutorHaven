import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import {
  getLevels,
  getMediumSubjectCounts,
  getSubjectBySlug,
  getSubjects,
  listTutorsByMedium,
} from "@/lib/data";
import { MEDIUMS } from "@/lib/data/types";
import { MEDIUM_LABELS } from "@/lib/format";
import { MEDIUM_SLUGS, mediumFromSlug } from "@/lib/mediums";
import { mediumPath, mediumSubjectPath, subjectPath, subjectSlugFromParam } from "@/lib/routes";
import { MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE } from "@/lib/seo/thresholds";

export async function generateStaticParams() {
  const counts = await getMediumSubjectCounts();
  return atLeastOne(
    counts.map((entry) => ({ medium: entry.medium, subject: subjectPath(entry.subject).slice(1) })),
    { medium: PLACEHOLDER_SLUG, subject: subjectPath(PLACEHOLDER_SLUG).slice(1) },
  );
}

async function loadPage(mediumSlug: string, subjectParam: string) {
  const medium = mediumFromSlug(mediumSlug);
  const subjectSlug = subjectSlugFromParam(subjectParam);
  const subject = subjectSlug ? await getSubjectBySlug(subjectSlug) : null;
  if (!medium || !subject) {
    return null;
  }
  const tutors = await listTutorsByMedium(medium, subject.id);
  if (tutors.length === 0) {
    return null;
  }
  return { medium, label: MEDIUM_LABELS[medium], subject, tutors };
}

export async function generateMetadata({
  params,
}: PageProps<"/medium/[medium]/[subject]">): Promise<Metadata> {
  const { medium: mediumSlug, subject: subjectParam } = await params;
  const page = await loadPage(mediumSlug, subjectParam);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { label, subject, tutors } = page;
  return {
    title: `${label} Medium ${subject.nameEn} Tuition in Sri Lanka`,
    description: `${tutors.length} ${subject.nameEn} ${tutors.length === 1 ? "tutor teaches" : "tutors teach"} in ${label} medium. Compare classes by town, grade and fees, including online classes, then call or WhatsApp.`,
    alternates: { canonical: mediumSubjectPath(mediumSlug, subject.slug) },
    robots:
      tutors.length < MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE
        ? { index: false, follow: true }
        : undefined,
  };
}

export default async function MediumSubjectPage({
  params,
  searchParams,
}: PageProps<"/medium/[medium]/[subject]">) {
  const { medium: mediumSlug, subject: subjectParam } = await params;
  const page = await loadPage(mediumSlug, subjectParam);
  if (!page) {
    notFound();
  }
  const { medium, label, subject, tutors } = page;
  const [levels, subjects, counts] = await Promise.all([
    getLevels(),
    getSubjects(),
    getMediumSubjectCounts(),
  ]);

  const otherSubjects = counts
    .filter(
      (entry) =>
        entry.medium === mediumSlug &&
        entry.subject !== subject.slug &&
        entry.count >= MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE,
    )
    .flatMap((entry) => {
      const other = subjects.find((item) => item.slug === entry.subject);
      return other
        ? [{ label: other.nameEn, href: mediumSubjectPath(mediumSlug, other.slug) }]
        : [];
    });
  const otherMediums = MEDIUMS.filter((entry) => entry !== medium).flatMap((entry) =>
    counts.some(
      (item) =>
        item.medium === MEDIUM_SLUGS[entry] &&
        item.subject === subject.slug &&
        item.count >= MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE,
    )
      ? [
          {
            label: `${MEDIUM_LABELS[entry]} medium ${subject.nameEn}`,
            href: mediumSubjectPath(MEDIUM_SLUGS[entry], subject.slug),
          },
        ]
      : [],
  );

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: `${label} medium`, path: mediumPath(mediumSlug) },
        { name: subject.nameEn, path: mediumSubjectPath(mediumSlug, subject.slug) },
      ]}
      heading={`${label} Medium ${subject.nameEn} Tuition`}
      subheading={<NativeNames item={subject} />}
      topic={`${label} medium ${subject.nameEn}`}
      place="Sri Lanka"
      tutors={tutors}
      basePath={mediumSubjectPath(mediumSlug, subject.slug)}
      filters={{ searchParams, levels }}
      linkGroups={[
        {
          title: "See more",
          links: [
            { label: `All ${subject.nameEn} tutors`, href: subjectPath(subject.slug) },
            ...otherMediums,
          ],
        },
        { title: `Other ${label} medium subjects`, links: otherSubjects },
      ]}
    />
  );
}
