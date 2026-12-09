import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { getLiveTutorSlugs } from "@/lib/data";
import { tutorMessagePath, tutorPath } from "@/lib/routes";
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
      <Link href={tutorPath(slug)} className={buttonVariants({ variant: "outline" })}>
        Back to the profile
      </Link>
    </div>
  );
}
