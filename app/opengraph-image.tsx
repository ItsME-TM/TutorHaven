import { ImageResponse } from "next/og";
import { OG_SIZE, OgCard } from "@/lib/og-image";
import { site } from "@/lib/site";

export const alt = `${site.name} – ${site.tagline}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <OgCard
      eyebrow="Tuition classes across Sri Lanka"
      title={site.tagline}
      subtitle="Search by subject, grade or town. Call or WhatsApp tutors directly."
      badge="Free for tutors"
    />,
    size,
  );
}
