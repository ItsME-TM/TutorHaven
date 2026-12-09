import { landingImage, LANDING_IMAGE_ALT, OG_SIZE } from "@/lib/og-image";
import { getTownBySlug, listLiveTutors } from "@/lib/data";

export { generateStaticParams } from "./page";

export const alt = LANDING_IMAGE_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ town: string }> }) {
  const { town: townSlug } = await params;
  const town = await getTownBySlug(townSlug);
  const count = town ? (await listLiveTutors({ townId: town.id })).length : 0;
  return landingImage({
    eyebrow: "All subjects",
    title: town ? `Tuition classes in ${town.nameEn}` : "Find a tutor",
    count,
  });
}
