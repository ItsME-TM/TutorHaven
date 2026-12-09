import Link from "next/link";
import { cn } from "@/lib/utils";

export const WIZARD_STEPS = [
  { slug: "basics", label: "Basics" },
  { slug: "subjects", label: "Subjects" },
  { slug: "classes", label: "Classes" },
  { slug: "photo", label: "Photo & bio" },
] as const;

export type WizardStep = (typeof WIZARD_STEPS)[number]["slug"];

/** 1 Basics · 2 Subjects · 3 Classes · 4 Photo & bio. Later steps unlock once a profile exists. */
export function WizardSteps({ current, hasProfile }: { current: WizardStep; hasProfile: boolean }) {
  const currentIndex = WIZARD_STEPS.findIndex((step) => step.slug === current);
  return (
    <nav aria-label="Profile steps">
      <ol className="grid grid-cols-4 gap-1.5 text-xs sm:text-sm">
        {WIZARD_STEPS.map((step, index) => {
          const active = index === currentIndex;
          const enabled = hasProfile || index === 0;
          const content = (
            <>
              <span
                className={cn(
                  "h-1.5 rounded-full",
                  index <= currentIndex ? "bg-primary" : "bg-muted-foreground/20",
                )}
              />
              <span
                className={cn(active ? "font-semibold text-foreground" : "text-muted-foreground")}
              >
                {index + 1}. {step.label}
              </span>
            </>
          );
          return (
            <li key={step.slug}>
              {enabled ? (
                <Link
                  href={`/dashboard/profile/${step.slug}`}
                  aria-current={active ? "step" : undefined}
                  className="flex flex-col gap-1.5 hover:underline"
                >
                  {content}
                </Link>
              ) : (
                <span className="flex flex-col gap-1.5">{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
