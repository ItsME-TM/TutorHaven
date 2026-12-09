import { landingImage, LANDING_IMAGE_ALT, OG_SIZE } from "@/lib/og-image";
import { getSubjectBySlug, getTownBySlug, listLiveTutors } from "@/lib/data";
import { subjectSlugFromParam } from "@/lib/routes";

export { generateStaticParams } from "./page";

export const alt = LANDING_IMAGE_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ subject: string; town: string }>;
}) {
  const { subject: subjectParam, town: townSlug } = await params;
  const slug = subjectSlugFromParam(subjectParam);
  const [subject, town] = await Promise.all([
    slug ? getSubjectBySlug(slug) : null,
    getTownBySlug(townSlug),
  ]);
  const count =
    subject && town ? (await listLiveTutors({ subjectId: subject.id, townId: town.id })).length : 0;
  return landingImage({
    eyebrow: town ? `Classes in ${town.nameEn}` : "Tuition classes",
    title: subject && town ? `${subject.nameEn} tuition in ${town.nameEn}` : "Find a tutor",
    count,
  });
}
