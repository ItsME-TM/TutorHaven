import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Printer } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { getLiveTutorBySlug, getLiveTutorSlugs } from "@/lib/data";
import { formatList, formatMediums, formatPhone } from "@/lib/format";
import { qrSvg } from "@/lib/qr";
import { absoluteUrl, tutorPath, tutorQrPath, tutorSharePath } from "@/lib/routes";
import { describeSubjects, townNames } from "@/lib/seo/tutor-content";
import { site } from "@/lib/site";
import { GLASS_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/tutor/[slug]/share">): Promise<Metadata> {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  return {
    title: tutor ? `Share ${tutor.displayName}'s profile` : "Tutor not found",
    // A tool page with the same content as the profile: never index it.
    robots: { index: false, follow: true },
  };
}

export default async function TutorSharePage({ params }: PageProps<"/tutor/[slug]/share">) {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  if (!tutor) {
    notFound();
  }

  const profileUrl = absoluteUrl(tutorPath(tutor.slug));
  const svg = await qrSvg(profileUrl);
  const towns = townNames(tutor);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 print:hidden">
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: tutor.displayName, path: tutorPath(tutor.slug) },
            { name: "Share", path: tutorSharePath(tutor.slug) },
          ]}
        />
        <h1 className="text-3xl font-bold tracking-tight">Share kit</h1>
        <p className="max-w-2xl text-muted-foreground">
          Print this poster for your class notice board, or download the QR code for banners,
          leaflets and your WhatsApp status. Scanning it opens your profile.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={tutorQrPath(tutor.slug)}
            download
            className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2 px-4")}
          >
            <Download aria-hidden />
            Download QR code (SVG)
          </a>
          <Link
            href={tutorPath(tutor.slug)}
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-10 px-4")}
          >
            Back to profile
          </Link>
        </div>
        <p className={cn("flex items-center gap-2 p-3 text-sm", GLASS_CARD)}>
          <Printer className="size-4 text-primary" aria-hidden />
          To print the poster, press Ctrl + P (or Share → Print on a phone). Only the white poster
          is printed.
        </p>
      </div>

      {/* The poster: white with dark text so it prints well on any printer. */}
      <section
        aria-label="Printable poster"
        className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center text-neutral-900 shadow-2xl print:max-w-none print:shadow-none"
      >
        <p className="text-sm font-semibold tracking-wide text-teal-700 uppercase">
          {towns.length > 0 ? `Tuition in ${formatList(towns)}` : "Online tuition"}
        </p>
        <h2 className="text-3xl font-bold">{tutor.displayName}</h2>
        <p className="text-neutral-700">{formatList(describeSubjects(tutor))}</p>
        <p className="text-sm text-neutral-600">{formatMediums(tutor.mediums)} medium</p>
        <div
          className="w-56 [&_svg]:h-auto [&_svg]:w-full"
          role="img"
          aria-label={`QR code linking to ${profileUrl}`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="text-sm text-neutral-600">Scan to see classes, fees and timetable</p>
        {tutor.phonePublic && (
          <p className="text-2xl font-bold">{formatPhone(tutor.phonePublic)}</p>
        )}
        <p className="text-xs break-all text-neutral-500">
          {profileUrl.replace(/^https?:\/\//, "")}
        </p>
        <p className="text-xs text-neutral-400">Listed on {site.name}</p>
      </section>
    </div>
  );
}
