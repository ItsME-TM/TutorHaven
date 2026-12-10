import type { Subject, Tutor } from "@/lib/data/types";
import { CLASS_TYPE_LABELS, formatFeeRange, formatList, formatMediums } from "@/lib/format";

/**
 * Text generated from a tutor's structured data: page title, meta description,
 * a summary paragraph and FAQ. This gives every profile unique, useful text
 * even when the tutor's own bio is short (see "SEO strategy" in docs/PLAN.md).
 */

const META_DESCRIPTION_MAX = 160;

export type Faq = { question: string; answer: string };

/** One entry per subject with its levels, e.g. "Chemistry (A/L and Cambridge / Edexcel A Level)". */
export function describeSubjects(tutor: Tutor): string[] {
  const levelsBySubject = new Map<number, { subject: Subject; levels: string[] }>();
  for (const item of tutor.subjects) {
    const entry = levelsBySubject.get(item.subject.id) ?? { subject: item.subject, levels: [] };
    entry.levels.push(item.level.nameEn);
    levelsBySubject.set(item.subject.id, entry);
  }
  return Array.from(
    levelsBySubject.values(),
    (entry) => `${entry.subject.nameEn} (${formatList(entry.levels)})`,
  );
}

export function mainSubject(tutor: Tutor): Subject | null {
  return tutor.subjects[0]?.subject ?? null;
}

export function townNames(tutor: Tutor): string[] {
  return Array.from(new Set(tutor.locations.map((item) => item.town.nameEn)));
}

export function teachesOnline(tutor: Tutor): boolean {
  return tutor.classTypes.includes("online");
}

/** `{Name} – {Main subject} Tuition in {Town} | {Level}`; the layout template adds the site name. */
export function tutorPageTitle(tutor: Tutor): string {
  const subject = mainSubject(tutor);
  const town = townNames(tutor)[0];
  const level = tutor.subjects[0]?.level.nameEn;

  let title = tutor.displayName;
  if (subject) {
    title += ` – ${subject.nameEn} Tuition`;
  }
  if (town) {
    title += ` in ${town}`;
  }
  if (level) {
    title += ` | ${level}`;
  }
  return title;
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  const cut = text.slice(0, maxLength - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export function tutorMetaDescription(tutor: Tutor): string {
  const subjects = formatList(describeSubjects(tutor));
  const towns = formatList(townNames(tutor));
  const parts = [
    `${tutor.displayName} teaches ${subjects} in ${formatMediums(tutor.mediums)} medium`,
    towns ? ` in ${towns}` : "",
    teachesOnline(tutor) ? " and online" : "",
    ". Call or WhatsApp to join a class.",
  ];
  return truncate(parts.join(""), META_DESCRIPTION_MAX);
}

// Sentence openers are picked by slug so summaries do not all read the same.
const SUMMARY_OPENERS = [
  (name: string, subjects: string) => `${name} teaches ${subjects}`,
  (name: string, subjects: string) => `${name} runs classes for ${subjects}`,
  (name: string, subjects: string) => `Students join ${name} for ${subjects}`,
];

function pickBySlug<T>(slug: string, options: T[]): T {
  let total = 0;
  for (const character of slug) {
    total += character.charCodeAt(0);
  }
  return options[total % options.length];
}

export function tutorSummary(tutor: Tutor): string {
  const opener = pickBySlug(tutor.slug, SUMMARY_OPENERS);
  const sentences: string[] = [];

  let first = `${opener(tutor.displayName, formatList(describeSubjects(tutor)))} in ${formatMediums(tutor.mediums)} medium`;
  const towns = townNames(tutor);
  if (towns.length > 0) {
    first += ` at ${formatList(towns)}`;
  }
  sentences.push(`${first}.`);

  const classTypes = tutor.classTypes.map((type) => CLASS_TYPE_LABELS[type].toLowerCase());
  if (classTypes.length > 0) {
    sentences.push(`Class types: ${formatList(classTypes)}.`);
  }
  if (tutor.yearsExperience) {
    sentences.push(`${tutor.yearsExperience} years of teaching experience.`);
  }
  const fees = formatFeeRange(tutor.feeMinLkr, tutor.feeMaxLkr);
  if (fees) {
    sentences.push(`Fees from ${fees}.`);
  }
  return sentences.join(" ");
}

export function tutorFaqs(tutor: Tutor): Faq[] {
  const firstName = tutor.displayName.split(" ")[0];
  const faqs: Faq[] = [];

  faqs.push({
    question: `Does ${firstName} offer online classes?`,
    answer: teachesOnline(tutor)
      ? `Yes. ${firstName} teaches online as well as in person, so students anywhere in Sri Lanka can join.`
      : `${firstName} currently teaches in person only. Contact ${firstName} to ask about online options.`,
  });

  const fees = formatFeeRange(tutor.feeMinLkr, tutor.feeMaxLkr);
  faqs.push({
    question: `What are ${firstName}'s class fees?`,
    answer: fees
      ? `Fees are ${fees}, depending on the class. Call or WhatsApp ${firstName} for the exact fee.`
      : `${firstName} has not listed fees. Call or WhatsApp to ask.`,
  });

  faqs.push({
    question: `Which medium does ${firstName} teach in?`,
    answer: `${firstName} teaches in ${formatMediums(tutor.mediums)} medium.`,
  });

  const towns = townNames(tutor);
  if (towns.length > 0) {
    faqs.push({
      question: `Where are ${firstName}'s classes held?`,
      answer: `Classes are held in ${formatList(towns)}.`,
    });
  }

  // The tutor's own questions: unique text that no other page has.
  const generated = new Set(faqs.map((faq) => faq.question.toLowerCase()));
  for (const faq of tutor.faqs) {
    if (!generated.has(faq.question.toLowerCase())) {
      faqs.push(faq);
    }
  }
  return faqs;
}
