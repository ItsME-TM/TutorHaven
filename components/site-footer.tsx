import Link from "next/link";
import { site } from "@/lib/site";
import { countLiveTutorsBySubject, countLiveTutorsByTown, getSubjects, getTowns } from "@/lib/data";
import {
  EXAMS_PATH,
  FEES_PATH,
  GUIDES_PATH,
  MAP_PATH,
  mediumPath,
  ONLINE_PATH,
  subjectPath,
  SUBJECTS_PATH,
  townPath,
  TOWNS_PATH,
} from "@/lib/routes";

const POPULAR_COUNT = 6;

type FooterLink = { label: string; href: string };

const STATIC_GROUPS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Find a tutor",
    links: [
      { label: "Subjects", href: SUBJECTS_PATH },
      { label: "Grades and exams", href: EXAMS_PATH },
      { label: "Towns", href: TOWNS_PATH },
      { label: "Tutor map", href: MAP_PATH },
      { label: "Online classes", href: ONLINE_PATH },
      { label: "English medium", href: mediumPath("english") },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "Guides", href: GUIDES_PATH },
      { label: "Tuition fees", href: FEES_PATH },
      { label: "List your class free", href: "/join" },
    ],
  },
  {
    title: site.name,
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

function topBy<T extends { slug: string }>(items: T[], counts: { slug: string; count: number }[]) {
  const countBySlug = new Map(counts.map((item) => [item.slug, item.count]));
  return items
    .filter((item) => countBySlug.has(item.slug))
    .sort(
      (first, second) => (countBySlug.get(second.slug) ?? 0) - (countBySlug.get(first.slug) ?? 0),
    )
    .slice(0, POPULAR_COUNT);
}

/** Site-wide links. The popular subjects and towns spread internal links to the busiest landing pages. */
export async function SiteFooter() {
  const [subjects, towns, subjectCounts, townCounts] = await Promise.all([
    getSubjects(),
    getTowns(),
    countLiveTutorsBySubject(),
    countLiveTutorsByTown(),
  ]);
  const groups = [
    {
      title: "Popular subjects",
      links: topBy(subjects, subjectCounts).map((subject) => ({
        label: `${subject.nameEn} tuition`,
        href: subjectPath(subject.slug),
      })),
    },
    {
      title: "Popular towns",
      links: topBy(towns, townCounts).map((town) => ({
        label: `Tuition in ${town.nameEn}`,
        href: townPath(town.slug),
      })),
    },
    ...STATIC_GROUPS,
  ].filter((group) => group.links.length > 0);

  return (
    <footer className="mt-auto border-t bg-muted/30 print:hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 text-sm text-muted-foreground">
        <nav aria-label="Footer" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {groups.map((group) => (
            <div key={group.title} className="flex flex-col gap-2">
              <p className="font-medium text-foreground">{group.title}</p>
              <ul className="flex flex-col gap-1.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="transition-colors hover:text-primary">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex flex-col gap-1 border-t pt-4 text-xs">
          <p>{site.tagline}. Free for tutors during launch.</p>
          <p>
            {site.name} lists tutors but does not employ them or check their teaching. Contact:{" "}
            <a href={`mailto:${site.contactEmail}`} className="underline hover:text-foreground">
              {site.contactEmail}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
