import { BIO_GOAL } from "@/lib/bio";

/**
 * Profile completeness score with tips for the dashboard. The weights match
 * public.tutor_completeness() in db/migrations, which stores the score
 * the listing order uses.
 */
export type CompletenessInput = {
  displayName: string;
  headline: string;
  bio: string;
  hasPhoto: boolean;
  subjectCount: number;
  locationCount: number;
  teachesOnline: boolean;
  phonePublic: string;
  mediumCount: number;
  qualifications: string;
  feeMinLkr: number | null;
  timetable: string;
};

type Check = { points: number; tip: string; earned: (input: CompletenessInput) => number };

const CHECKS: Check[] = [
  {
    points: 10,
    tip: "Add your name and a short headline (at least 10 characters).",
    earned: (input) => (input.displayName.length >= 2 && input.headline.length >= 10 ? 10 : 0),
  },
  {
    points: 20,
    tip: "Write a bio of at least 300 characters. Profiles with a real bio rank better on Google.",
    earned: (input) => (input.bio.length >= BIO_GOAL ? 20 : input.bio.length >= 100 ? 10 : 0),
  },
  {
    points: 15,
    tip: "Add a clear photo of yourself.",
    earned: (input) => (input.hasPhoto ? 15 : 0),
  },
  {
    points: 15,
    tip: "Add at least one subject and grade.",
    earned: (input) => (input.subjectCount > 0 ? 15 : 0),
  },
  {
    points: 15,
    tip: "Add a town where you teach, or choose online classes.",
    earned: (input) => (input.locationCount > 0 || input.teachesOnline ? 15 : 0),
  },
  {
    points: 10,
    tip: "Add a phone number parents can call.",
    earned: (input) => (input.phonePublic !== "" ? 10 : 0),
  },
  {
    points: 5,
    tip: "Choose your teaching medium (Sinhala, Tamil or English).",
    earned: (input) => (input.mediumCount > 0 ? 5 : 0),
  },
  {
    points: 5,
    tip: "List your qualifications.",
    earned: (input) => (input.qualifications.length >= 10 ? 5 : 0),
  },
  {
    points: 5,
    tip: "Add your fees or your weekly timetable.",
    earned: (input) => (input.feeMinLkr !== null || input.timetable.length >= 10 ? 5 : 0),
  },
];

export function completeness(input: CompletenessInput): { score: number; tips: string[] } {
  let score = 0;
  const tips: string[] = [];
  for (const check of CHECKS) {
    const earned = check.earned(input);
    score += earned;
    if (earned < check.points) {
      tips.push(check.tip);
    }
  }
  return { score, tips };
}

export type MissingItem = {
  field: "headline" | "subject" | "place" | "phone" | "bio";
  what: string;
  section: "about" | "classes" | "contact";
};

/**
 * Minimum a profile needs before it can be sent for review, and where to add
 * it. The dashboard asks for the first one, so the bio (most writing) is last.
 */
export function missingForReview(input: CompletenessInput): MissingItem[] {
  const missing: MissingItem[] = [];
  if (input.headline.length < 10)
    missing.push({ field: "headline", what: "a headline", section: "about" });
  if (input.subjectCount === 0)
    missing.push({ field: "subject", what: "at least one subject", section: "classes" });
  if (input.locationCount === 0 && !input.teachesOnline)
    missing.push({ field: "place", what: "a town or online classes", section: "classes" });
  if (input.phonePublic === "")
    missing.push({ field: "phone", what: "a phone number", section: "contact" });
  if (input.bio.length < BIO_GOAL)
    missing.push({
      field: "bio",
      what: `a bio of at least ${BIO_GOAL} characters`,
      section: "about",
    });
  return missing;
}
