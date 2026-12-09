import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { NativeNames } from "@/components/native-names";
import { countLiveTutorsByLevel, getLevels } from "@/lib/data";
import { examPath, EXAMS_PATH } from "@/lib/routes";
import { GLASS_CARD, INTERACTIVE_CARD, REVEAL, revealDelay } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tuition Classes by Grade and Exam – O/L, A/L, Grade 5",
  description:
    "Find tutors for the Grade 5 Scholarship, O/L, A/L, Cambridge and Edexcel exams and primary grades across Sri Lanka. Compare classes by town, subject and medium.",
  alternates: { canonical: EXAMS_PATH },
};

export default async function ExamsPage() {
  const [levels, counts] = await Promise.all([getLevels(), countLiveTutorsByLevel()]);
  const countBySlug = new Map(counts.map((item) => [item.slug, item.count]));
  const levelsWithTutors = levels.filter((level) => countBySlug.has(level.slug));

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Grades and exams", path: EXAMS_PATH },
        ]}
      />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Tuition by grade and exam</h1>
        <p className="max-w-3xl text-muted-foreground">
          Choose a grade or exam to see tutors by town and subject, from primary classes to A/L and
          university.
        </p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {levelsWithTutors.map((level, index) => (
          <li key={level.id} className={REVEAL} style={revealDelay(index)}>
            <Link
              href={examPath(level.slug)}
              className={cn("flex flex-col gap-1 p-4", GLASS_CARD, INTERACTIVE_CARD)}
            >
              <span className="font-semibold">{level.nameEn}</span>
              <NativeNames item={level} className="text-sm text-muted-foreground" />
              <span className="text-sm text-primary">
                {countBySlug.get(level.slug)}{" "}
                {countBySlug.get(level.slug) === 1 ? "tutor" : "tutors"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
