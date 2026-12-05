import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { ContentPage } from "@/components/content-page";
import { site } from "@/lib/site";
import { GLASS_CARD, INTERACTIVE_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const PATH = "/contact";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact the ${site.name} team about listing a class, a profile report or anything else.`,
  alternates: { canonical: PATH },
};

const TOPICS = [
  { title: "List my class", subject: "I want to list my class" },
  { title: "Report a profile", subject: "Report a profile" },
  { title: "Update or delete my profile", subject: "Update or delete my profile" },
  { title: "Something else", subject: "Question" },
];

export default function ContactPage() {
  return (
    <ContentPage
      title="Contact us"
      path={PATH}
      intro="We usually reply within one working day. To contact a tutor, use the Call or WhatsApp button on their profile."
    >
      <div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {TOPICS.map((topic) => (
            <li key={topic.title}>
              <a
                href={`mailto:${site.contactEmail}?subject=${encodeURIComponent(topic.subject)}`}
                className={cn(
                  "flex items-center gap-3 p-4 no-underline",
                  GLASS_CARD,
                  INTERACTIVE_CARD,
                )}
              >
                <Mail className="size-5 text-primary" aria-hidden />
                <span className="text-foreground">{topic.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p>
        Or email us at <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.
      </p>
    </ContentPage>
  );
}
