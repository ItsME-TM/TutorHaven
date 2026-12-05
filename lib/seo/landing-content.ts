import type { Tutor } from "@/lib/data/types";
import { MEDIUM_LABELS } from "@/lib/format";
import type { Faq } from "./tutor-content";
import { teachesOnline } from "./tutor-content";

/** Text for subject / town / district landing pages, built from real listing data. */

function plural(count: number, singular: string, pluralWord = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralWord}`;
}

/** "12 tutors · 8 Sinhala medium · 3 teach online" */
export function landingDataLine(tutors: Tutor[]): string {
  const parts = [plural(tutors.length, "tutor")];

  for (const medium of ["si", "ta", "en"] as const) {
    const count = tutors.filter((tutor) => tutor.mediums.includes(medium)).length;
    if (count > 0) {
      parts.push(`${count} ${MEDIUM_LABELS[medium]} medium`);
    }
  }

  const onlineCount = tutors.filter(teachesOnline).length;
  if (onlineCount > 0) {
    parts.push(`${onlineCount} teach online`);
  }
  return parts.join(" · ");
}

export function landingIntro(topic: string, place: string): string {
  return (
    `Find ${topic} classes in ${place}. Compare tutors by grade, exam, medium and class type, ` +
    `read their profiles, then call or WhatsApp the tutor directly. Listing is free for tutors, ` +
    `and every profile is checked before it goes live.`
  );
}

export function landingFaqs(topic: string, place: string, tutors: Tutor[]): Faq[] {
  const onlineCount = tutors.filter(teachesOnline).length;
  return [
    {
      question: `How many ${topic} tutors are listed in ${place}?`,
      answer: `There are currently ${plural(tutors.length, "tutor")} listed for ${topic} in ${place}.`,
    },
    {
      question: `Are there online ${topic} classes?`,
      answer:
        onlineCount > 0
          ? `Yes. ${plural(onlineCount, "tutor")} on this page also teach${onlineCount === 1 ? "es" : ""} online.`
          : `None of the tutors on this page list online classes yet. Contact a tutor to ask about online lessons.`,
    },
    {
      question: `How do I contact a tutor?`,
      answer: `Open a tutor's profile and tap Call or WhatsApp. You contact the tutor directly; there is no booking fee.`,
    },
  ];
}
