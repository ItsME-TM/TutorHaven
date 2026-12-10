import { landingImage, LANDING_IMAGE_ALT, OG_SIZE } from "@/lib/og-image";
import { getDistrictBySlug, listLiveTutors } from "@/lib/data";

export { generateStaticParams } from "./page";

export const alt = LANDING_IMAGE_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ district: string }>;
}) {
  const { district: districtSlug } = await params;
  const district = await getDistrictBySlug(districtSlug);
  const count = district ? (await listLiveTutors({ districtId: district.id })).length : 0;
  return landingImage({
    eyebrow: district ? `${district.province} Province` : "Sri Lanka",
    title: district ? `Tutors in ${district.nameEn} District` : "Find a tutor",
    count,
  });
}
