import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { getLiveTutorBySlug, getLiveTutorSlugs } from "@/lib/data";
import { parentNudgeText } from "@/lib/enquiry-forward";
import { whatsappHref } from "@/lib/format";
import { tutorMessagePath, tutorPath } from "@/lib/routes";
import { site } from "@/lib/site";
import { trackUrl } from "@/lib/tracking";
import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export const metadata: Metadata = {
  title: "Message sent",
  robots: { index: false, follow: false },
};

export default async function MessageThanksPage({
  params,
}: PageProps<"/tutor/[slug]/message/thanks">) {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Send a message", path: tutorMessagePath(slug) },
          { name: "Sent", path: `${tutorMessagePath(slug)}/thanks` },
        ]}
      />
      <h1 className="text-2xl font-bold tracking-tight">Message sent</h1>
      <p className="text-muted-foreground">
        The tutor will reply by phone, WhatsApp or email. Most tutors reply within a day or two.
      </p>
      {tutor?.whatsapp && (
        <>
          <p className="text-muted-foreground">
            For a faster reply, let {tutor.displayName} know on WhatsApp too.
          </p>
          <a
            href={whatsappHref(tutor.whatsapp, parentNudgeText(tutor.displayName, site.name))}
            ping={trackUrl(slug, "whatsapp")}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants()}
          >
            <MessageCircle aria-hidden />
            Tell {tutor.displayName} on WhatsApp
          </a>
        </>
      )}
      <Link href={tutorPath(slug)} className={buttonVariants({ variant: "outline" })}>
        Back to the profile
      </Link>
    </div>
  );
}
