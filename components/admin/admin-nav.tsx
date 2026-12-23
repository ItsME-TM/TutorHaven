import Link from "next/link";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Queue" },
  { href: "/admin/tutors", label: "Tutors" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/verification", label: "Verification" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/taxonomy", label: "Subjects & towns" },
  { href: "/admin/search-demand", label: "Search demand" },
  { href: "/admin/audit", label: "Audit log" },
];

export function AdminNav({ current }: { current: string }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
        <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
          Your dashboard
        </Link>
      </div>
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto border-b pb-px text-sm">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current === link.href ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-t-md px-3 py-2 hover:bg-muted",
              current === link.href && "border-b-2 border-primary font-medium text-foreground",
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export const STATUS_BADGE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  pending: "bg-amber-100 text-amber-900",
  live: "bg-primary/15 text-primary",
  rejected: "bg-destructive/10 text-destructive",
  suspended: "bg-destructive/10 text-destructive",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_BADGE[status])}>
      {status}
    </span>
  );
}
