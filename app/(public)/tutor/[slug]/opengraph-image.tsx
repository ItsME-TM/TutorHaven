import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import { ImageResponse } from "next/og";
import { getLiveTutorBySlug, getLiveTutorSlugs } from "@/lib/data";
import { formatList, formatMediums } from "@/lib/format";
import { OG_SIZE, OgCard } from "@/lib/og-image";
import { describeSubjects, townNames } from "@/lib/seo/tutor-content";

export const alt = "Tutor profile";
export const size = OG_SIZE;
export const contentType = "image/png";

export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export default async function TutorOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  if (!tutor) {
    return new ImageResponse(
      <OgCard eyebrow="Tutor profile" title="Find a tutor near you" />,
      size,
    );
  }

  const towns = townNames(tutor);
  return new ImageResponse(
    <OgCard
      eyebrow={towns.length > 0 ? `Tutor in ${formatList(towns)}` : "Online tutor"}
      title={tutor.displayName}
      subtitle={`${formatList(describeSubjects(tutor))} · ${formatMediums(tutor.mediums)} medium`}
      badge="Call or WhatsApp"
    />,
    size,
  );
}
