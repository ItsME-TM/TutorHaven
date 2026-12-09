import { z } from "zod";
import { REVIEWER_RELATIONS } from "@/lib/data/types";
import { blockedWords, containsLink } from "@/lib/moderation";
import { normalizeSriLankaPhone } from "./tutor";

/**
 * zod schemas for the forms visitors fill in on a tutor's profile (enquiry,
 * review) and for the tutor's verification request.
 */

const noLinks = (label: string) => (value: string) =>
  !containsLink(value) || `${label} cannot contain links`;
const polite = (label: string) => (value: string) =>
  blockedWords(value).length === 0 || `${label} contains words we do not allow`;

/** Adds the link and word checks to a text field. */
function cleanText(min: number, max: number, label: string, minMessage: string) {
  return z
    .string()
    .trim()
    .min(min, minMessage)
    .max(max, `${label} can be at most ${max} characters`)
    .superRefine((value, context) => {
      for (const check of [noLinks(label), polite(label)]) {
        const result = check(value);
        if (result !== true) context.addIssue({ code: "custom", message: result });
      }
    });
}

const optionalPhone = z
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

const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .refine((value) => value === "" || z.email().safeParse(value).success, "Enter a valid email")
  .transform((value) => value.toLowerCase());

export const enquirySchema = z
  .object({
    parentName: cleanText(2, 80, "Your name", "Enter your name"),
    contactPhone: optionalPhone,
    contactEmail: optionalEmail,
    studentLevel: z.string().trim().max(80),
    message: cleanText(10, 1500, "Message", "Write a message of at least 10 characters"),
  })
  .refine((value) => value.contactPhone !== "" || value.contactEmail !== "", {
    message: "Give a phone number or an email so the tutor can reply",
    path: ["contactPhone"],
  });
export type EnquiryInput = z.infer<typeof enquirySchema>;

export const ENQUIRY_STATUSES = ["new", "replied", "archived"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const reviewSchema = z.object({
  reviewerName: cleanText(2, 60, "Your name", "Enter your name"),
  reviewerRelation: z.enum(REVIEWER_RELATIONS, "Choose student or parent"),
  rating: z.coerce
    .number("Choose a star rating")
    .int("Choose a star rating")
    .min(1, "Choose a star rating")
    .max(5, "Choose a star rating"),
  body: cleanText(20, 1500, "Review", "Write at least 20 characters about the classes"),
  reviewerContact: z.string().trim().min(5, "Give a phone number or email").max(200),
  confirm: z.literal(true, "Confirm that you studied with this tutor (or your child did)"),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const VERIFICATION_DOC_KINDS = {
  degree: "Degree or diploma certificate",
  teaching_certificate: "Teaching certificate (NIE, PGDE, college of education)",
  school_letter: "Letter from a school or institute where you teach",
  other: "Other proof of qualification",
} as const;

export const VERIFICATION_FILE_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Same as the verification-docs bucket limit (Vercel caps request bodies at 4.5 MB). */
export const VERIFICATION_MAX_BYTES = 4 * 1024 * 1024;

export const verificationSchema = z.object({
  docKind: z.enum(
    Object.keys(VERIFICATION_DOC_KINDS) as [keyof typeof VERIFICATION_DOC_KINDS],
    "Choose what kind of document this is",
  ),
  note: z.string().trim().max(500, "The note can be at most 500 characters"),
  file: z
    .object({ size: z.number(), type: z.string() })
    .refine((file) => file.size > 0, "Choose a file to upload")
    .refine((file) => file.size <= VERIFICATION_MAX_BYTES, "The file must be 4 MB or smaller")
    .refine((file) => file.type in VERIFICATION_FILE_TYPES, "Upload a PDF, JPG, PNG or WebP file"),
});

/** Field names of the zod issues, for the ?invalid= query string (no free text in URLs). */
export function invalidFields(issues: readonly { path: readonly PropertyKey[] }[]): string {
  return Array.from(new Set(issues.map((issue) => String(issue.path[0] ?? "default")))).join(",");
}
