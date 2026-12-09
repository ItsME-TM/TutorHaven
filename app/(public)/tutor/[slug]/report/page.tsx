import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Field, Select, TextArea, TextInput } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { getLiveTutorBySlug, getLiveTutorSlugs } from "@/lib/data";
import { tutorPath, tutorReportPath } from "@/lib/routes";
import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import { GLASS_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { REPORT_REASONS } from "@/lib/validation/tutor";
import { submitReport } from "./actions";

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/tutor/[slug]/report">): Promise<Metadata> {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  return {
    title: tutor ? `Report ${tutor.displayName}'s profile` : "Tutor not found",
    alternates: { canonical: tutorReportPath(slug) },
    robots: { index: false, follow: false },
  };
}

/** Plain HTML form posting to a Server Action: no client JavaScript on this public page. */
export default async function ReportPage({ params }: PageProps<"/tutor/[slug]/report">) {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  if (!tutor) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: tutor.displayName, path: tutorPath(tutor.slug) },
          { name: "Report", path: tutorReportPath(tutor.slug) },
        ]}
      />
      <h1 className="text-2xl font-bold tracking-tight">Report this profile</h1>
      <p className="text-muted-foreground">
        Tell us what is wrong with {tutor.displayName}&apos;s profile. We read every report. The
        tutor does not see who reported them.
      </p>
      <form action={submitReport} className={cn(GLASS_CARD, "flex flex-col gap-4 p-5")}>
        <input type="hidden" name="slug" value={tutor.slug} />
        <div aria-hidden className="absolute -left-[9999px]">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <Field label="What is wrong?">
          <Select name="reason" required defaultValue="">
            <option value="" disabled>
              Choose a reason
            </option>
            {Object.entries(REPORT_REASONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Details (optional)">
          <TextArea name="details" rows={4} maxLength={2000} />
        </Field>
        <Field label="Your phone or email (optional)" hint="Only if you want us to reply.">
          <TextInput name="contact" maxLength={200} />
        </Field>
        <Button type="submit" size="lg" className="h-11 w-full sm:w-fit sm:px-6">
          Send report
        </Button>
      </form>
    </div>
  );
}
