import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Subjects", href: "/subjects", hideOnPhone: false },
  { label: "Map", href: "/map", hideOnPhone: false },
  { label: "Online", href: "/online", hideOnPhone: true },
  { label: "Search", href: "/search", hideOnPhone: false },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/70 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="group flex items-center gap-2 font-semibold">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary transition-transform duration-300 group-hover:rotate-[-8deg]">
            <GraduationCap className="size-4" aria-hidden />
          </span>
          {site.name}
        </Link>
        <nav
          aria-label="Main"
          className="flex items-center gap-3 text-sm text-muted-foreground sm:gap-5"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "transition-colors hover:text-foreground",
                link.hideOnPhone && "max-sm:hidden",
              )}
            >
              {link.label}
            </Link>
          ))}
          <Link href="/join" className={cn(buttonVariants({ size: "sm" }), "max-sm:hidden")}>
            For tutors
          </Link>
        </nav>
      </div>
    </header>
  );
}
