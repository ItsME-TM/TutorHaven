import { landingImage, LANDING_IMAGE_ALT, OG_SIZE } from "@/lib/og-image";
import { getLevelBySlug, listLiveTutors } from "@/lib/data";

export { generateStaticParams } from "./page";

export const alt = LANDING_IMAGE_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ level: string }> }) {
  const { level: levelSlug } = await params;
  const level = await getLevelBySlug(levelSlug);
  const count = level ? (await listLiveTutors({ levelId: level.id })).length : 0;
  return landingImage({
    eyebrow: "Grades and exams",
    title: level ? `${level.nameEn} tuition classes` : "Find a tutor",
    count,
  });
}
