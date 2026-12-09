import { atLeastOne, PLACEHOLDER_SLUG } from "@/lib/static-params";
import { getLiveTutorBySlug, getLiveTutorSlugs } from "@/lib/data";
import { qrSvg } from "@/lib/qr";
import { absoluteUrl, tutorPath } from "@/lib/routes";

/** Downloadable QR code (SVG) pointing at a tutor's profile, for banners and leaflets. */
export async function generateStaticParams() {
  const slugs = await getLiveTutorSlugs();
  return atLeastOne(
    slugs.map((slug) => ({ slug })),
    { slug: PLACEHOLDER_SLUG },
  );
}

export async function GET(_request: Request, { params }: RouteContext<"/tutor/[slug]/qr">) {
  const { slug } = await params;
  const tutor = await getLiveTutorBySlug(slug);
  if (!tutor) {
    return new Response("Not found", { status: 404 });
  }

  const svg = await qrSvg(absoluteUrl(tutorPath(tutor.slug)));
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Content-Disposition": `attachment; filename="${tutor.slug}-qr.svg"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
