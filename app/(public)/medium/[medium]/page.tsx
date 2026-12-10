import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { getLevels, getMediumSubjectCounts, getSubjects, listTutorsByMedium } from "@/lib/data";
import { MEDIUMS } from "@/lib/data/types";
import { MEDIUM_LABELS } from "@/lib/format";
import { MEDIUM_SLUGS, mediumFromSlug } from "@/lib/mediums";
import { mediumPath, mediumSubjectPath } from "@/lib/routes";
import { MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE } from "@/lib/seo/thresholds";

export async function generateStaticParams() {
  return atLeastOne(
    MEDIUMS.map((medium) => ({ medium: MEDIUM_SLUGS[medium] })),
    { medium: PLACEHOLDER_SLUG },
  );
}

async function loadPage(mediumSlug: string) {
  const medium = mediumFromSlug(mediumSlug);
  if (!medium) {
    return null;
  }
  const tutors = await listTutorsByMedium(medium);
  if (tutors.length === 0) {
    return null;
  }
  return { medium, label: MEDIUM_LABELS[medium], tutors };
}

export async function generateMetadata({
  params,
}: PageProps<"/medium/[medium]">): Promise<Metadata> {
  const { medium: mediumSlug } = await params;
  const page = await loadPage(mediumSlug);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { label, tutors } = page;
  return {
    title: `${label} Medium Tuition Classes in Sri Lanka`,
    description: `${tutors.length} tutors teach in ${label} medium. Compare ${label} medium classes for O/L, A/L, Grade 5 and more by subject and town, then call or WhatsApp.`,
    alternates: { canonical: mediumPath(mediumSlug) },
  };
}

export default async function MediumPage({ params, searchParams }: PageProps<"/medium/[medium]">) {
  const { medium: mediumSlug } = await params;
  const page = await loadPage(mediumSlug);
  if (!page) {
    notFound();
  }
  const { medium, label, tutors } = page;
  const [levels, subjects, counts] = await Promise.all([
    getLevels(),
    getSubjects(),
    getMediumSubjectCounts(),
  ]);

  const subjectLinks = counts
    .filter(
      (entry) =>
        entry.medium === MEDIUM_SLUGS[medium] && entry.count >= MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE,
    )
    .sort((first, second) => second.count - first.count)
    .flatMap((entry) => {
      const subject = subjects.find((item) => item.slug === entry.subject);
      return subject
        ? [
            {
              label: subject.nameEn,
              note: String(entry.count),
              href: mediumSubjectPath(MEDIUM_SLUGS[medium], subject.slug),
            },
          ]
        : [];
    });
  const otherMediums = MEDIUMS.filter((entry) => entry !== medium).map((entry) => ({
    label: `${MEDIUM_LABELS[entry]} medium`,
    href: mediumPath(MEDIUM_SLUGS[entry]),
  }));

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: `${label} medium`, path: mediumPath(mediumSlug) },
      ]}
      heading={`${label} Medium Tuition Classes`}
      topic={`${label} medium`}
      place="Sri Lanka"
      tutors={tutors}
      basePath={mediumPath(mediumSlug)}
      filters={{ searchParams, levels }}
      linkGroups={[
        { title: `${label} medium subjects`, links: subjectLinks },
        { title: "Other mediums", links: otherMediums },
      ]}
    />
  );
}
