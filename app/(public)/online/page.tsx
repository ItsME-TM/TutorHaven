import type { Metadata } from "next";
import Link from "next/link";
import { Wifi } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { TutorList } from "@/components/tutor-list";
import { countOnlineTutorsBySubject, getSubjects, listOnlineTutors } from "@/lib/data";
import { ONLINE_PATH, onlineSubjectPath } from "@/lib/routes";
import { tutorListSchema } from "@/lib/seo/json-ld";
import { CHIP, REVEAL } from "@/lib/ui-classes";

export const metadata: Metadata = {
  title: "Online Tuition Classes in Sri Lanka",
  description:
    "Live online classes for O/L, A/L and more, from Sri Lankan tutors you can call or WhatsApp directly. Learn from anywhere on the island.",
  alternates: { canonical: ONLINE_PATH },
};

export default async function OnlinePage() {
  const [tutors, subjects, counts] = await Promise.all([
    listOnlineTutors(),
    getSubjects(),
    countOnlineTutorsBySubject(),
  ]);
  const countBySlug = new Map(counts.map((item) => [item.slug, item.count]));
  const onlineSubjects = subjects.filter((subject) => countBySlug.has(subject.slug));

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <JsonLd data={tutorListSchema(tutors)} />
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Online classes", path: ONLINE_PATH },
        ]}
      />
      <header className="flex flex-col gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Wifi className="size-5" aria-hidden />
        </span>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Online tuition classes</h1>
        <p className={`max-w-3xl leading-relaxed text-muted-foreground ${REVEAL}`}>
          These tutors teach live online, so students anywhere in Sri Lanka can join. Pick a
          subject, read the profile, then call or WhatsApp the tutor to ask about the next class.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Online subjects</h2>
        <ul className="flex flex-wrap gap-2">
          {onlineSubjects.map((subject) => (
            <li key={subject.id}>
              <Link href={onlineSubjectPath(subject.slug)} className={CHIP}>
                {subject.nameEn}
                <span className="text-muted-foreground">{countBySlug.get(subject.slug)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">All online tutors</h2>
        <TutorList tutors={tutors} emptyMessage="No tutors teach online yet." />
      </section>
    </div>
  );
}
