import { ImageResponse } from "next/og";
import { getGuide, GUIDES } from "@/lib/guides";
import { OG_SIZE, OgCard } from "@/lib/og-image";

export const alt = "Guide";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export default async function GuideOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuide(slug);
  return new ImageResponse(
    <OgCard
      eyebrow="Guide for parents and students"
      title={guide?.title ?? "Guides"}
      badge="Free to read"
    />,
    size,
  );
}
