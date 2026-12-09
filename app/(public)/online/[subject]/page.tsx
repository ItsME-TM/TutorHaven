import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import {
  countOnlineTutorsBySubject,
  getLevels,
  getSubjectBySlug,
  listOnlineTutors,
} from "@/lib/data";
import { ONLINE_PATH, onlineSubjectPath, subjectPath, subjectSlugFromParam } from "@/lib/routes";

export async function generateStaticParams() {
  const counts = await countOnlineTutorsBySubject();
  return atLeastOne(
    counts.map((item) => ({ subject: subjectPath(item.slug).slice(1) })),
    { subject: subjectPath(PLACEHOLDER_SLUG).slice(1) },
  );
}

async function loadPage(subjectParam: string) {
  const subjectSlug = subjectSlugFromParam(subjectParam);
  const subject = subjectSlug ? await getSubjectBySlug(subjectSlug) : null;
  if (!subject) {
    return null;
  }
  const tutors = await listOnlineTutors(subject.id);
  if (tutors.length === 0) {
    return null;
  }
  return { subject, tutors };
}

export async function generateMetadata({
  params,
}: PageProps<"/online/[subject]">): Promise<Metadata> {
  const { subject: subjectParam } = await params;
  const page = await loadPage(subjectParam);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { subject, tutors } = page;
  return {
    title: `Online ${subject.nameEn} Classes – Learn from Anywhere in Sri Lanka`,
    description: `${tutors.length} ${subject.nameEn} ${tutors.length === 1 ? "tutor teaches" : "tutors teach"} live online. Compare grades, medium and fees, then call or WhatsApp.`,
    alternates: { canonical: onlineSubjectPath(subject.slug) },
  };
}

export default async function OnlineSubjectPage({
  params,
  searchParams,
}: PageProps<"/online/[subject]">) {
  const { subject: subjectParam } = await params;
  const page = await loadPage(subjectParam);
  if (!page) {
    notFound();
  }
  const { subject, tutors } = page;
  const levels = await getLevels();

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: "Online classes", path: ONLINE_PATH },
        { name: subject.nameEn, path: onlineSubjectPath(subject.slug) },
      ]}
      heading={`Online ${subject.nameEn} Classes`}
      subheading={<NativeNames item={subject} />}
      topic={`online ${subject.nameEn}`}
      place="Sri Lanka"
      tutors={tutors}
      basePath={onlineSubjectPath(subject.slug)}
      filters={{ searchParams, levels }}
      linkGroups={[
        {
          title: "Prefer a class near you?",
          links: [{ label: `${subject.nameEn} classes by town`, href: subjectPath(subject.slug) }],
        },
      ]}
    />
  );
}
