import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shown when an admin has checked the tutor's qualification document. */
export function VerifiedBadge({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span
      title="Qualification checked by our team"
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-primary/12 font-medium text-primary",
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs",
        className,
      )}
    >
      <BadgeCheck className={compact ? "size-3" : "size-3.5"} aria-hidden />
      Verified
    </span>
  );
}
