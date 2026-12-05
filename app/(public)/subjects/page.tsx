import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { countLiveTutorsBySubject, getSubjects } from "@/lib/data";
import type { Subject } from "@/lib/data/types";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/format";
import { subjectPath, SUBJECTS_PATH } from "@/lib/routes";
import { GLASS_CARD, INTERACTIVE_CARD, REVEAL, revealDelay } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "All Tuition Subjects in Sri Lanka",
  description:
    "Browse tuition classes by subject: maths, science, languages, ICT, commerce and more. Find tutors for O/L, A/L and other exams across Sri Lanka.",
  alternates: { canonical: SUBJECTS_PATH },
};

type CategoryGroup = { category: string; subjects: Subject[] };

function groupByCategory(subjects: Subject[]): CategoryGroup[] {
  const groups = new Map<string, Subject[]>();
  for (const subject of subjects) {
    const list = groups.get(subject.category) ?? [];
    list.push(subject);
    groups.set(subject.category, list);
  }
  return Array.from(groups, ([category, list]) => ({ category, subjects: list }));
}

export default async function SubjectsPage() {
  const [subjects, counts] = await Promise.all([getSubjects(), countLiveTutorsBySubject()]);
  const countBySlug = new Map(counts.map((item) => [item.slug, item.count]));
  // Only subjects with tutors: their landing pages 404 otherwise.
  const groups = groupByCategory(subjects.filter((subject) => countBySlug.has(subject.slug)));

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Subjects", path: SUBJECTS_PATH },
        ]}
      />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Tuition subjects</h1>
        <p className="max-w-3xl text-muted-foreground">
          Pick a subject to see tutors by town, grade and medium.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group, index) => (
          <section
            key={group.category}
            className={cn("flex flex-col gap-3 p-4", GLASS_CARD, REVEAL)}
            style={revealDelay(index)}
          >
            <h2 className="font-semibold text-primary">
              {SUBJECT_CATEGORY_LABELS[group.category] ?? group.category}
            </h2>
            <ul className="flex flex-col gap-1">
              {group.subjects.map((subject) => (
                <li key={subject.id}>
                  <Link
                    href={subjectPath(subject.slug)}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2 py-1.5 text-sm",
                      INTERACTIVE_CARD,
                      "hover:bg-muted/60",
                    )}
                  >
                    {subject.nameEn}
                    <span className="text-xs text-muted-foreground">
                      {countBySlug.get(subject.slug)}{" "}
                      {countBySlug.get(subject.slug) === 1 ? "tutor" : "tutors"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
