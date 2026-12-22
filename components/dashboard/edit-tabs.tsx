import Link from "next/link";
import { cn } from "@/lib/utils";

/** The edit profile pages. Tutors can open them in any order. */
export const EDIT_SECTIONS = [
  { slug: "basics", label: "Basics" },
  { slug: "subjects", label: "Subjects" },
  { slug: "classes", label: "Classes & fees" },
  { slug: "photo", label: "Photo & bio" },
  { slug: "faqs", label: "Questions" },
] as const;

export type EditSection = (typeof EDIT_SECTIONS)[number]["slug"];

export function editSectionPath(section: EditSection): string {
  return `/dashboard/profile/${section}`;
}

export function EditTabs({ current }: { current: EditSection }) {
  return (
    <nav aria-label="Edit profile">
      <ul className="flex flex-wrap gap-1.5 text-sm">
        {EDIT_SECTIONS.map((section) => {
          const active = section.slug === current;
          return (
            <li key={section.slug}>
              <Link
                href={editSectionPath(section.slug)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-3 transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card/80 hover:border-primary/50 hover:text-primary",
                )}
              >
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
