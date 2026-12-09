import { site } from "@/lib/site";

/**
 * Every public URL is built here so slugs stay consistent across pages,
 * sitemap and JSON-LD. Subject URLs end in "-tuition" (e.g. /maths-tuition).
 */
export const SUBJECT_URL_SUFFIX = "-tuition";

export function tutorPath(tutorSlug: string): string {
  return `/tutor/${tutorSlug}`;
}

export function tutorSharePath(tutorSlug: string): string {
  return `${tutorPath(tutorSlug)}/share`;
}

export function tutorReportPath(tutorSlug: string): string {
  return `${tutorPath(tutorSlug)}/report`;
}

export function tutorMessagePath(tutorSlug: string): string {
  return `${tutorPath(tutorSlug)}/message`;
}

export function tutorReviewPath(tutorSlug: string): string {
  return `${tutorPath(tutorSlug)}/review`;
}

export function tutorQrPath(tutorSlug: string): string {
  return `${tutorPath(tutorSlug)}/qr`;
}

export function subjectPath(subjectSlug: string): string {
  return `/${subjectSlug}${SUBJECT_URL_SUFFIX}`;
}

export function subjectTownPath(subjectSlug: string, townSlug: string): string {
  return `${subjectPath(subjectSlug)}/${townSlug}`;
}

export function subjectTownLevelPath(
  subjectSlug: string,
  townSlug: string,
  levelSlug: string,
): string {
  return `${subjectTownPath(subjectSlug, townSlug)}/${levelSlug}`;
}

export const ONLINE_PATH = "/online";

export function onlineSubjectPath(subjectSlug: string): string {
  return `${ONLINE_PATH}${subjectPath(subjectSlug)}`;
}

export const MAP_PATH = "/map";
export const SUBJECTS_PATH = "/subjects";
export const TOWNS_PATH = "/towns";

export function townPath(townSlug: string): string {
  return `/tuition-in/${townSlug}`;
}

export function districtPath(districtSlug: string): string {
  return `/district/${districtSlug}`;
}

export const EXAMS_PATH = "/exams";

export function examPath(levelSlug: string): string {
  return `${EXAMS_PATH}/${levelSlug}`;
}

export function examTownPath(levelSlug: string, townSlug: string): string {
  return `${examPath(levelSlug)}/${townSlug}`;
}

export const MEDIUM_PATH = "/medium";

export function mediumPath(mediumSlug: string): string {
  return `${MEDIUM_PATH}/${mediumSlug}`;
}

export function mediumSubjectPath(mediumSlug: string, subjectSlug: string): string {
  return `${mediumPath(mediumSlug)}${subjectPath(subjectSlug)}`;
}

export const FEES_PATH = "/tuition-fees";
export const GUIDES_PATH = "/guides";

export function guidePath(guideSlug: string): string {
  return `${GUIDES_PATH}/${guideSlug}`;
}

export function searchPath(query: string): string {
  return `/search?q=${encodeURIComponent(query)}`;
}

/** "/maths-tuition" segment -> "maths". Returns null for anything that is not a subject URL. */
export function subjectSlugFromParam(param: string): string | null {
  if (!param.endsWith(SUBJECT_URL_SUFFIX)) {
    return null;
  }
  const slug = param.slice(0, -SUBJECT_URL_SUFFIX.length);
  return slug.length > 0 ? slug : null;
}

export function absoluteUrl(path: string): string {
  return `${site.url}${path === "/" ? "" : path}`;
}
