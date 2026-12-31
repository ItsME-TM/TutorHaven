import { z } from "zod";
import { BIO_MAX } from "@/lib/bio";
import { CLASS_TYPES, MEDIUMS } from "@/lib/data/types";
import { RESERVED_SLUGS, SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from "@/lib/slug";

/**
 * zod schemas for every tutor form. Server Actions parse FormData with these,
 * so nothing reaches the database without passing them.
 */

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  trimmed(max).transform((value) => (value === "" ? null : value));

/** Sri Lankan numbers: 0771234567, 077 123 4567, +94771234567, 94771234567. */
export function normalizeSriLankaPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  const match = digits.match(/^(?:\+?94|0)(\d{9})$/);
  return match ? `0${match[1]}` : null;
}

const phone = z
  .string()
  .trim()
  .transform((value, context) => {
    if (value === "") return "";
    const normalized = normalizeSriLankaPhone(value);
    if (!normalized) {
      context.addIssue({ code: "custom", message: "Enter a Sri Lankan number like 077 123 4567" });
      return z.NEVER;
    }
    return normalized;
  });

const optionalUrl = (host: RegExp, label: string) =>
  z
    .string()
    .trim()
    .transform((value, context) => {
      if (value === "") return null;
      const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      try {
        const url = new URL(withScheme);
        if (!host.test(url.hostname)) throw new Error();
        return url.toString();
      } catch {
        context.addIssue({ code: "custom", message: `Enter a ${label} link` });
        return z.NEVER;
      }
    });

const optionalInt = (min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((value, context) => {
      if (value === "") return null;
      const number = Number(value.replace(/[,\s]/g, ""));
      if (!Number.isInteger(number) || number < min || number > max) {
        context.addIssue({ code: "custom", message: `Enter a whole number from ${min} to ${max}` });
        return z.NEVER;
      }
      return number;
    });

export const aboutSchema = z.object({
  displayName: trimmed(80).min(2, "Enter your name"),
  headline: trimmed(120).min(10, "Write a headline of at least 10 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(SLUG_MIN, `At least ${SLUG_MIN} characters`)
    .max(SLUG_MAX, `At most ${SLUG_MAX} characters`)
    .regex(SLUG_PATTERN, "Use only lowercase letters, numbers and single hyphens")
    .refine((slug) => !RESERVED_SLUGS.has(slug), "That profile link is reserved. Try another."),
  yearsExperience: optionalInt(0, 70),
  qualifications: trimmed(1000),
});
export type AboutInput = z.infer<typeof aboutSchema>;

const requiredPhone = phone.refine(
  (value) => value !== "",
  "Enter a phone number parents can call",
);

export const contactSchema = z.object({
  phonePublic: requiredPhone,
  whatsapp: phone.transform((value) => (value === "" ? null : value)),
  facebookUrl: optionalUrl(/(^|\.)(facebook\.com|fb\.com)$/i, "Facebook"),
  youtubeUrl: optionalUrl(/(^|\.)(youtube\.com|youtu\.be)$/i, "YouTube"),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const subjectsSchema = z.object({
  pairs: z
    .array(
      z.object({ subjectId: z.number().int().positive(), levelId: z.number().int().positive() }),
    )
    .max(60, "At most 60 subject and grade pairs")
    .min(1, "Add at least one subject and grade"),
});

/** The one-page setup for new tutors: only what a parent needs to find and call them. */
export const setupSchema = z
  .object({
    displayName: aboutSchema.shape.displayName,
    phonePublic: requiredPhone,
    phoneIsWhatsapp: z.boolean(),
    pairs: subjectsSchema.shape.pairs,
    mediums: z.array(z.enum(MEDIUMS)).min(1, "Choose at least one medium"),
    townId: z.number().int().positive().nullable(),
    online: z.boolean(),
  })
  .refine((value) => value.townId !== null || value.online, {
    message: "Choose a town where you teach, or tick “I teach online”",
    path: ["townId"],
  });
export type SetupInput = z.infer<typeof setupSchema>;

const locationSchema = z
  .object({
    townId: z.number().int().positive(),
    venueName: optionalText(120),
    addressLine: optionalText(200),
    isHomeVisit: z.boolean(),
    showExactLocation: z.boolean(),
    venueLat: z.number().min(5.5).max(10.1).nullable(),
    venueLng: z.number().min(79.3).max(82.1).nullable(),
  })
  .refine((value) => (value.venueLat === null) === (value.venueLng === null), {
    message: "Enter both latitude and longitude, or neither",
  });

export const classesSchema = z
  .object({
    mediums: z.array(z.enum(MEDIUMS)).min(1, "Choose at least one medium"),
    classTypes: z.array(z.enum(CLASS_TYPES)),
    feeMinLkr: optionalInt(0, 1_000_000),
    feeMaxLkr: optionalInt(0, 1_000_000),
    timetable: trimmed(1000),
    locations: z.array(locationSchema).max(10, "At most 10 class locations"),
  })
  .refine(
    (value) =>
      value.feeMinLkr === null || value.feeMaxLkr === null || value.feeMaxLkr >= value.feeMinLkr,
    { message: "The highest fee must be at least the lowest fee", path: ["feeMaxLkr"] },
  )
  .refine((value) => value.locations.length > 0 || value.classTypes.includes("online"), {
    message: "Add a town where you teach, or choose online classes",
    path: ["locations"],
  });
export type ClassesInput = z.infer<typeof classesSchema>;

export const bioSchema = z.object({
  bio: trimmed(BIO_MAX).min(100, "Write at least 100 characters (300+ is best)"),
});

export const MAX_TUTOR_FAQS = 6;
export const FAQ_QUESTION_MAX = 150;
export const FAQ_ANSWER_MAX = 600;

/** Tutor-written FAQ. Empty rows are dropped; a half-filled row is an error. */
export const faqsSchema = z.object({
  faqs: z
    .array(
      z
        .object({
          question: trimmed(FAQ_QUESTION_MAX),
          answer: trimmed(FAQ_ANSWER_MAX),
        })
        .refine(
          (faq) => (faq.question === "") === (faq.answer === ""),
          "Fill in both the question and the answer, or leave both empty",
        )
        .refine(
          (faq) => faq.question === "" || faq.question.length >= 8,
          "Each question needs at least 8 characters",
        )
        .refine(
          (faq) => faq.answer === "" || faq.answer.length >= 10,
          "Each answer needs at least 10 characters",
        ),
    )
    .max(MAX_TUTOR_FAQS)
    .transform((faqs) => faqs.filter((faq) => faq.question !== "")),
});

export const photoPathSchema = z
  .string()
  .regex(/^tutors\/[0-9a-f-]{36}\/avatar-\d+\.webp$/, "Unexpected photo path");

export const REPORT_REASONS = {
  fake: "Fake or impersonated profile",
  wrong_details: "Wrong phone number or details",
  inappropriate: "Inappropriate content",
  spam: "Spam or advertising",
  other: "Something else",
} as const;

export const reportSchema = z.object({
  reason: z.enum(Object.keys(REPORT_REASONS) as [keyof typeof REPORT_REASONS]),
  details: trimmed(2000),
  reporterContact: trimmed(200),
});

export const REJECT_REASONS = [
  "Photo is missing or not a real photo of you",
  "Bio is too short or copied from another site",
  "Phone number did not answer or is not yours",
  "Subjects, towns or fees look wrong",
  "Content breaks our terms",
] as const;

/** Reads every value of a repeated form field. */
export function formStrings(form: FormData, key: string): string[] {
  return form.getAll(key).map((value) => (typeof value === "string" ? value : ""));
}

export function formString(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

/** Readable list of zod issues for a form error message. */
export function issueMessages(error: z.ZodError): string[] {
  return Array.from(new Set(error.issues.map((issue) => issue.message)));
}
