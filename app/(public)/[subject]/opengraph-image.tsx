import { landingImage, LANDING_IMAGE_ALT, OG_SIZE } from "@/lib/og-image";
import { getSubjectBySlug, listLiveTutors } from "@/lib/data";
import { subjectSlugFromParam } from "@/lib/routes";

export { generateStaticParams } from "./page";

export const alt = LANDING_IMAGE_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ subject: string }> }) {
  const { subject: subjectParam } = await params;
  const slug = subjectSlugFromParam(subjectParam);
  const subject = slug ? await getSubjectBySlug(slug) : null;
  const count = subject ? (await listLiveTutors({ subjectId: subject.id })).length : 0;
  return landingImage({
    eyebrow: "Tuition classes across Sri Lanka",
    title: subject ? `${subject.nameEn} tuition` : "Find a tutor",
    count,
  });
}
