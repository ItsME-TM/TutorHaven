import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { type LinkItem, LandingPage } from "@/components/landing-page";
import { NativeNames } from "@/components/native-names";
import { TutorList } from "@/components/tutor-list";
import { DistrictMap } from "@/components/district-map";
import {
  countLiveTutorsBySubject,
  getDistricts,
  getLevels,
  getSubjectBySlug,
  listLiveTutors,
} from "@/lib/data";
import type { District, Tutor } from "@/lib/data/types";
import {
  districtPath,
  onlineSubjectPath,
  subjectPath,
  subjectSlugFromParam,
  subjectTownPath,
} from "@/lib/routes";

export async function generateStaticParams() {
  const counts = await countLiveTutorsBySubject();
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
  const tutors = await listLiveTutors({ subjectId: subject.id });
  // Thin-content rule: no live tutors means no page.
  if (tutors.length === 0) {
    return null;
  }
  return { subject, tutors };
}

export async function generateMetadata({ params }: PageProps<"/[subject]">): Promise<Metadata> {
  const { subject: subjectParam } = await params;
  const page = await loadPage(subjectParam);
  if (!page) {
    return { title: "Page not found", robots: { index: false } };
  }
  const { subject, tutors } = page;
  return {
    title: `${subject.nameEn} Tuition Classes in Sri Lanka`,
    description: `${tutors.length} ${subject.nameEn} tutors across Sri Lanka. Compare classes by town, grade and medium, then call or WhatsApp the tutor.`,
    alternates: { canonical: subjectPath(subject.slug) },
  };
}

export default async function SubjectPage({ params, searchParams }: PageProps<"/[subject]">) {
  const { subject: subjectParam } = await params;
  const page = await loadPage(subjectParam);
  if (!page) {
    notFound();
  }
  const { subject, tutors } = page;
  const [levels, districts] = await Promise.all([getLevels(), getDistricts()]);
  const onlineCount = tutors.filter((tutor) => tutor.classTypes.includes("online")).length;

  // District shading for the mini-map: tutors of this subject only.
  const countByDistrict = new Map<string, number>();
  for (const tutor of tutors) {
    for (const slug of new Set(tutor.locations.map((item) => item.district.slug))) {
      countByDistrict.set(slug, (countByDistrict.get(slug) ?? 0) + 1);
    }
  }

  return (
    <LandingPage
      breadcrumbs={[
        { name: "Home", path: "/" },
        { name: `${subject.nameEn} tuition`, path: subjectPath(subject.slug) },
      ]}
      heading={`${subject.nameEn} Tuition in Sri Lanka`}
      subheading={<NativeNames item={subject} />}
      topic={subject.nameEn}
      place="Sri Lanka"
      tutors={tutors}
      basePath={subjectPath(subject.slug)}
      filters={{ searchParams, levels }}
      renderTutors={(list) => <TutorsByDistrict tutors={list} />}
      linkGroups={[
        { title: `${subject.nameEn} classes by town`, links: townLinks(tutors, subject.slug) },
        {
          title: "Learn online",
          links:
            onlineCount > 0
              ? [
                  {
                    label: `Online ${subject.nameEn} classes`,
                    note: String(onlineCount),
                    href: onlineSubjectPath(subject.slug),
                  },
                ]
              : [],
        },
      ]}
    >
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">{subject.nameEn} tutors by district</h2>
        <DistrictMap
          districts={districts}
          countBySlug={countByDistrict}
          className="mx-auto max-w-[260px] md:mx-0"
        />
      </section>
    </LandingPage>
  );
}

function townLinks(tutors: Tutor[], subjectSlug: string): LinkItem[] {
  const counts = new Map<string, { name: string; count: number }>();
  for (const tutor of tutors) {
    for (const item of tutor.locations) {
      const entry = counts.get(item.town.slug) ?? { name: item.town.nameEn, count: 0 };
      entry.count += 1;
      counts.set(item.town.slug, entry);
    }
  }
  return Array.from(counts, ([townSlug, entry]) => ({
    label: entry.name,
    note: String(entry.count),
    href: subjectTownPath(subjectSlug, townSlug),
  })).sort((first, second) => first.label.localeCompare(second.label));
}

/** Tutors grouped under their district; a tutor in two districts appears in both. */
function TutorsByDistrict({ tutors }: { tutors: Tutor[] }) {
  const groups = new Map<number, { district: District; tutors: Tutor[] }>();
  for (const tutor of tutors) {
    for (const item of tutor.locations) {
      const group = groups.get(item.district.id) ?? { district: item.district, tutors: [] };
      if (!group.tutors.includes(tutor)) {
        group.tutors.push(tutor);
      }
      groups.set(item.district.id, group);
    }
  }
  const sortedGroups = Array.from(groups.values()).sort((first, second) =>
    first.district.nameEn.localeCompare(second.district.nameEn),
  );
  const onlineOnly = tutors.filter((tutor) => tutor.locations.length === 0);

  return (
    <div className="flex flex-col gap-6">
      {sortedGroups.map((group) => (
        <section key={group.district.id} className="flex flex-col gap-3">
          <h2 className="flex items-baseline justify-between gap-2 text-lg font-semibold">
            {group.district.nameEn} District
            <Link
              href={districtPath(group.district.slug)}
              className="text-sm font-normal text-muted-foreground hover:underline"
            >
              All subjects in {group.district.nameEn}
            </Link>
          </h2>
          <TutorList tutors={group.tutors} />
        </section>
      ))}
      {onlineOnly.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Online, island-wide</h2>
          <TutorList tutors={onlineOnly} />
        </section>
      )}
    </div>
  );
}
