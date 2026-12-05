import Link from "next/link";
import { site } from "@/lib/site";
import { MAP_PATH, ONLINE_PATH, SUBJECTS_PATH, TOWNS_PATH } from "@/lib/routes";

const LINK_GROUPS = [
  {
    title: "Find a tutor",
    links: [
      { label: "Subjects", href: SUBJECTS_PATH },
      { label: "Towns", href: TOWNS_PATH },
      { label: "Tutor map", href: MAP_PATH },
      { label: "Online classes", href: ONLINE_PATH },
    ],
  },
  {
    title: "For tutors",
    links: [{ label: "List your class free", href: "/join" }],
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

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t bg-muted/30 print:hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 text-sm text-muted-foreground">
        <nav aria-label="Footer" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {LINK_GROUPS.map((group) => (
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
