/**
 * Simple content checks for text that visitors send (enquiries, reviews) and
 * for tutor bios (plan: "a simple word filter on bios"). Pure and unit tested.
 */

const LINK_PATTERN = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(com|lk|net|org|io|info|xyz|me|co)\b/i;

/** 9+ digits in a row, allowing spaces, dots or dashes between them. */
const PHONE_PATTERN = /(?:\+?\d[\s.-]?){9,}/;

// Kept short on purpose: an admin reviews everything flagged.
const BLOCKED_WORDS = [
  "exam paper leak",
  "leaked paper",
  "guaranteed results",
  "guaranteed pass",
  "100% pass",
  "fuck",
  "shit",
  "bitch",
  "bastard",
];

export function containsLink(text: string): boolean {
  return LINK_PATTERN.test(text);
}

export function containsPhoneNumber(text: string): boolean {
  return PHONE_PATTERN.test(text);
}

export function blockedWords(text: string): string[] {
  const lower = text.toLowerCase();
  return BLOCKED_WORDS.filter((word) => lower.includes(word));
}

/** Reasons a tutor bio needs a closer look by an admin (shown in the admin area). */
export function bioFlags(bio: string, ownPhones: string[] = []): string[] {
  const flags: string[] = [];
  if (containsLink(bio)) {
    flags.push("Bio contains a link");
  }
  const digitsInBio = (bio.match(new RegExp(PHONE_PATTERN.source, "g")) ?? []).map((match) =>
    match.replace(/\D/g, ""),
  );
  const own = ownPhones.map((phone) => phone.replace(/\D/g, "").replace(/^94/, "0"));
  if (digitsInBio.some((digits) => !own.includes(digits.replace(/^94/, "0")))) {
    flags.push("Bio contains a phone number that is not the tutor's own");
  }
  const words = blockedWords(bio);
  if (words.length > 0) {
    flags.push(`Bio contains blocked words: ${words.join(", ")}`);
  }
  return flags;
}
