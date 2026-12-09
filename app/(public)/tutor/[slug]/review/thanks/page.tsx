import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { getLiveTutorSlugs } from "@/lib/data";
import { tutorReviewPath, tutorPath } from "@/lib/routes";
import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export const metadata: Metadata = {
  title: "Thanks for your review",
  robots: { index: false, follow: false },
};

export default async function ReviewThanksPage({
  params,
}: PageProps<"/tutor/[slug]/review/thanks">) {
  const { slug } = await params;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Write a review", path: tutorReviewPath(slug) },
          { name: "Thanks", path: `${tutorReviewPath(slug)}/thanks` },
        ]}
      />
      <h1 className="text-2xl font-bold tracking-tight">Thanks for your review</h1>
      <p className="text-muted-foreground">
        Our team reads every review before it goes on the profile, usually within a few days.
      </p>
      <Link href={tutorPath(slug)} className={buttonVariants({ variant: "outline" })}>
        Back to the profile
      </Link>
    </div>
  );
}
