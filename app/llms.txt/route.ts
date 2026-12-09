import { countLiveTutorsBySubject, getSubjects } from "@/lib/data";
import { GUIDES } from "@/lib/guides";
import {
  absoluteUrl,
  EXAMS_PATH,
  FEES_PATH,
  guidePath,
  GUIDES_PATH,
  MAP_PATH,
  ONLINE_PATH,
  subjectPath,
  SUBJECTS_PATH,
  TOWNS_PATH,
} from "@/lib/routes";
import { site } from "@/lib/site";

/**
 * /llms.txt (https://llmstxt.org): a short Markdown map of the site for AI
 * assistants and AI search, pointing at the pages that answer most questions.
 */
export async function GET() {
  const [subjects, counts] = await Promise.all([getSubjects(), countLiveTutorsBySubject()]);
  const countBySlug = new Map(counts.map((item) => [item.slug, item.count]));
  const topSubjects = subjects
    .filter((subject) => countBySlug.has(subject.slug))
    .sort(
      (first, second) => (countBySlug.get(second.slug) ?? 0) - (countBySlug.get(first.slug) ?? 0),
    )
    .slice(0, 15);

  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.tagline}. A directory of tuition classes and private tutors in Sri Lanka: Grade 5 Scholarship, O/L, A/L, Cambridge and Edexcel, in Sinhala, Tamil and English medium, in person and online. Parents contact tutors directly by phone or WhatsApp; listing is free for tutors and every profile is checked before it goes live.`,
    "",
    "## Find tutors",
    "",
    `- [All subjects](${absoluteUrl(SUBJECTS_PATH)}): every subject with live tutors`,
    `- [Grades and exams](${absoluteUrl(EXAMS_PATH)}): tutors by exam, then by town`,
    `- [Towns](${absoluteUrl(TOWNS_PATH)}): tuition classes by town and district`,
    `- [Online classes](${absoluteUrl(ONLINE_PATH)}): tutors who teach online island-wide`,
    `- [Tutor map](${absoluteUrl(MAP_PATH)}): interactive map of class locations`,
    `- [Tuition fees](${absoluteUrl(FEES_PATH)}): typical fees by subject and exam`,
    "",
    "## Popular subjects",
    "",
    ...topSubjects.map(
      (subject) =>
        `- [${subject.nameEn} tuition](${absoluteUrl(subjectPath(subject.slug))}): ${countBySlug.get(subject.slug)} ${countBySlug.get(subject.slug) === 1 ? "tutor" : "tutors"}`,
    ),
    "",
    "## Guides",
    "",
    `- [All guides](${absoluteUrl(GUIDES_PATH)})`,
    ...GUIDES.map(
      (guide) => `- [${guide.title}](${absoluteUrl(guidePath(guide.slug))}): ${guide.description}`,
    ),
    "",
    "## Optional",
    "",
    `- [About](${absoluteUrl("/about")})`,
    `- [Contact](${absoluteUrl("/contact")}): ${site.contactEmail}`,
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
