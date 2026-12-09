import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { getLiveTutorSlugs } from "@/lib/data";
import { tutorPath, tutorReportPath } from "@/lib/routes";
import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export const metadata: Metadata = {
  title: "Thanks for your report",
  robots: { index: false, follow: false },
};

export default async function ReportThanksPage({
  params,
}: PageProps<"/tutor/[slug]/report/thanks">) {
  const { slug } = await params;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Report", path: tutorReportPath(slug) },
          { name: "Thanks", path: `${tutorReportPath(slug)}/thanks` },
        ]}
      />
      <h1 className="text-2xl font-bold tracking-tight">Thanks, we got your report</h1>
      <p className="text-muted-foreground">An admin will look at it soon.</p>
      <Link href={tutorPath(slug)} className={buttonVariants({ variant: "outline" })}>
        Back to the profile
      </Link>
    </div>
  );
}
