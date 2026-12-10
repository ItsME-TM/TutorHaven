import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import {
  countLiveTutorsByLevel,
  countLiveTutorsBySubject,
  getLevels,
  getSubjects,
} from "@/lib/data";
import { getGuide, GUIDES } from "@/lib/guides";
import { examPath, guidePath, GUIDES_PATH, subjectPath } from "@/lib/routes";
import { articleSchema } from "@/lib/seo/json-ld";
import { CHIP } from "@/lib/ui-classes";

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) {
    return { title: "Page not found", robots: { index: false } };
  }
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: guidePath(guide.slug) },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: guidePath(guide.slug),
      publishedTime: guide.published,
      modifiedTime: guide.updated,
    },
  };
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) {
    notFound();
  }
  const [levels, subjects, levelCounts, subjectCounts] = await Promise.all([
    getLevels(),
    getSubjects(),
    countLiveTutorsByLevel(),
    countLiveTutorsBySubject(),
  ]);
  // Link only to landing pages that exist (empty ones return 404).
  const levelLinks = guide.levels.flatMap((levelSlug) => {
    const level = levels.find((entry) => entry.slug === levelSlug);
    return level && levelCounts.some((entry) => entry.slug === levelSlug)
      ? [{ label: `${level.nameEn} classes`, href: examPath(level.slug) }]
      : [];
  });
  const subjectLinks = guide.subjects.flatMap((subjectSlug) => {
    const subject = subjects.find((entry) => entry.slug === subjectSlug);
    return subject && subjectCounts.some((entry) => entry.slug === subjectSlug)
      ? [{ label: `${subject.nameEn} tuition`, href: subjectPath(subject.slug) }]
      : [];
  });
  const otherGuides = GUIDES.filter((entry) => entry.slug !== guide.slug);

  return (
    <article className="flex max-w-3xl flex-col gap-6">
      <JsonLd
        data={articleSchema({
          title: guide.title,
          description: guide.description,
          path: guidePath(guide.slug),
          published: guide.published,
          updated: guide.updated,
        })}
      />
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Guides", path: GUIDES_PATH },
          { name: guide.title, path: guidePath(guide.slug) },
        ]}
      />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-balance md:text-3xl">
          {guide.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          Updated{" "}
          <time dateTime={guide.updated}>{dateFormatter.format(new Date(guide.updated))}</time>
        </p>
        <p className="text-lg leading-relaxed">{guide.intro}</p>
      </header>

      {guide.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="leading-relaxed">
              {paragraph}
            </p>
          ))}
          {section.bullets && (
            <ul className="flex list-disc flex-col gap-1 pl-5 leading-relaxed">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {levelLinks.length + subjectLinks.length > 0 && (
        <section className="flex flex-col gap-3 border-t pt-4">
          <h2 className="text-xl font-semibold">Find a tutor</h2>
          <ul className="flex flex-wrap gap-2">
            {[...levelLinks, ...subjectLinks].map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={CHIP}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">More guides</h2>
        <ul className="flex flex-col gap-1.5">
          {otherGuides.map((entry) => (
            <li key={entry.slug}>
              <Link href={guidePath(entry.slug)} className="text-primary hover:underline">
                {entry.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
