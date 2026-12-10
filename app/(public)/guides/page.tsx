import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { GUIDES } from "@/lib/guides";
import { guidePath, GUIDES_PATH } from "@/lib/routes";
import { GLASS_CARD, INTERACTIVE_CARD, REVEAL, revealDelay } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Guides for Parents and Students – Exams and Tuition in Sri Lanka",
  description:
    "Practical guides on choosing a tuition class, A/L streams, O/L planning, the Grade 5 Scholarship exam and online classes in Sri Lanka.",
  alternates: { canonical: GUIDES_PATH },
};

export default function GuidesPage() {
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Guides", path: GUIDES_PATH },
        ]}
      />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Guides</h1>
        <p className="max-w-3xl text-muted-foreground">
          Plain advice for parents and students on exams and choosing tuition classes.
        </p>
      </header>
      <ul className="grid gap-3 md:grid-cols-2">
        {GUIDES.map((guide, index) => (
          <li key={guide.slug} className={REVEAL} style={revealDelay(index)}>
            <Link
              href={guidePath(guide.slug)}
              className={cn("flex h-full flex-col gap-1.5 p-4", GLASS_CARD, INTERACTIVE_CARD)}
            >
              <h2 className="font-semibold text-balance">{guide.title}</h2>
              <p className="text-sm text-muted-foreground">{guide.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
