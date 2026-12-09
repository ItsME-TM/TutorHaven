import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { FaqSection } from "@/components/faq-section";
import { getLevels, getSubjects, listLiveTutors } from "@/lib/data";
import type { Tutor } from "@/lib/data/types";
import { formatLkr } from "@/lib/format";
import { examPath, FEES_PATH, subjectPath } from "@/lib/routes";
import { type FeeStats, feeStats } from "@/lib/seo/fees";

export const metadata: Metadata = {
  title: "Tuition Class Fees in Sri Lanka – Typical Monthly Fees by Subject",
  description:
    "Typical tuition class fees in Sri Lanka by subject and exam, from the fees tutors list on their profiles. Compare O/L, A/L and Grade 5 class fees.",
  alternates: { canonical: FEES_PATH },
};

type FeeRow = { label: string; href: string; stats: FeeStats };

function rowsFor<T extends { slug: string; nameEn: string }>(
  items: T[],
  tutors: Tutor[],
  matches: (tutor: Tutor, item: T) => boolean,
  href: (item: T) => string,
): FeeRow[] {
  return items
    .flatMap((item) => {
      const stats = feeStats(tutors.filter((tutor) => matches(tutor, item)));
      return stats ? [{ label: item.nameEn, href: href(item), stats }] : [];
    })
    .sort((first, second) => second.stats.count - first.stats.count);
}

export default async function TuitionFeesPage() {
  const [tutors, subjects, levels] = await Promise.all([
    listLiveTutors({}),
    getSubjects(),
    getLevels(),
  ]);
  const overall = feeStats(tutors);
  const bySubject = rowsFor(
    subjects,
    tutors,
    (tutor, subject) => tutor.subjects.some((item) => item.subject.id === subject.id),
    (subject) => subjectPath(subject.slug),
  );
  const byLevel = rowsFor(
    levels,
    tutors,
    (tutor, level) => tutor.subjects.some((item) => item.level.id === level.id),
    (level) => examPath(level.slug),
  );

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Tuition fees", path: FEES_PATH },
        ]}
      />
      <header className="flex max-w-3xl flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          Tuition class fees in Sri Lanka
        </h1>
        <p className="leading-relaxed text-muted-foreground">
          These figures come from the fees tutors list on their own profiles. The typical range is
          the middle half of listed fees, so very cheap and very expensive classes do not skew it.
          Fees change with class size, grade and town, so always confirm with the tutor.
        </p>
        {overall && (
          <p className="w-fit rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            All subjects: {formatLkr(overall.low)} – {formatLkr(overall.high).replace("LKR ", "")} ·
            median {formatLkr(overall.median)} · {overall.count} tutors
          </p>
        )}
      </header>

      <FeeTable title="Fees by subject" firstColumn="Subject" rows={bySubject} />
      <FeeTable title="Fees by grade and exam" firstColumn="Grade / exam" rows={byLevel} />

      <FaqSection
        faqs={[
          {
            question: "How are these tuition fees calculated?",
            answer:
              "For each tutor we take the lowest fee they list, then show the middle half of those fees (25th to 75th percentile) and the median. Subjects with fewer than two tutors listing a fee are left out.",
          },
          {
            question: "Why do fees differ so much between classes?",
            answer:
              "Mass classes with many students cost less per student than small group or individual classes. Home visits, A/L and international syllabus classes usually cost more.",
          },
          {
            question: "Are these monthly fees?",
            answer:
              "Most tutors list a monthly fee per subject, but some list a per-class fee. Check the tutor's profile or ask when you call.",
          },
        ]}
      />
    </div>
  );
}

function FeeTable({
  title,
  firstColumn,
  rows,
}: {
  title: string;
  firstColumn: string;
  rows: FeeRow[];
}) {
  if (rows.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                {firstColumn}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Typical fee
              </th>
              <th scope="col" className="px-3 py-2 font-medium max-sm:hidden">
                Median
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Tutors
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr key={row.href}>
                <td className="px-3 py-2">
                  <Link href={row.href} className="hover:underline">
                    {row.label}
                  </Link>
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {row.stats.low === row.stats.high
                    ? formatLkr(row.stats.low)
                    : `${formatLkr(row.stats.low)} – ${formatLkr(row.stats.high).replace("LKR ", "")}`}
                </td>
                <td className="px-3 py-2 whitespace-nowrap max-sm:hidden">
                  {formatLkr(row.stats.median)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{row.stats.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
