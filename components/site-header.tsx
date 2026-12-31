import Link from "next/link";
import { GraduationCap, Menu } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Subjects", href: "/subjects" },
  { label: "Exams", href: "/exams" },
  { label: "Map", href: "/map" },
  { label: "Online", href: "/online" },
  { label: "Guides", href: "/guides" },
];

const MENU_ID = "site-menu";
const LINK = "transition-colors hover:text-foreground";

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
            <Link key={link.href} href={link.href} className={cn(LINK, "max-md:hidden")}>
              {link.label}
            </Link>
          ))}
          <Link href="/search" className={LINK}>
            Search
          </Link>
          <Link href="/join" className={buttonVariants({ size: "sm" })}>
            For tutors
          </Link>
          <button
            type="button"
            popoverTarget={MENU_ID}
            aria-label="Menu"
            className="-mr-2 flex size-10 items-center justify-center rounded-lg hover:text-foreground md:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>
        </nav>
      </div>
      {/* Phone menu: a native popover, so it opens without client JavaScript.
          Plain <a> links load a new page, which also closes it. */}
      <nav
        id={MENU_ID}
        popover="auto"
        aria-label="More pages"
        className="fixed inset-auto top-14 right-2 m-0 w-48 rounded-xl border bg-card p-2 text-base text-foreground shadow-lg md:hidden"
      >
        <ul>
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load closes the menu */}
              <a href={link.href} className="flex h-11 items-center rounded-lg px-3 hover:bg-muted">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
