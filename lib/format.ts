import type { ClassType, Medium } from "@/lib/data/types";

export const MEDIUM_LABELS: Record<Medium, string> = {
  si: "Sinhala",
  ta: "Tamil",
  en: "English",
};

export const CLASS_TYPE_LABELS: Record<ClassType, string> = {
  individual: "Individual",
  group: "Group class",
  mass: "Mass class",
  online: "Online",
  home_visit: "Home visits",
};

/** Display names for subjects.csv "category"; unknown categories fall back to the raw value. */
export const SUBJECT_CATEGORY_LABELS: Record<string, string> = {
  mathematics: "Mathematics",
  science: "Science",
  technology: "Technology & IT",
  commerce: "Commerce",
  languages: "Languages",
  arts: "Arts",
  aesthetics: "Music, dance & art",
  religion: "Religion",
};

const SRI_LANKA_COUNTRY_CODE = "94";
const numberFormatter = new Intl.NumberFormat("en-US");

/** ["a"] -> "a", ["a","b"] -> "a and b", ["a","b","c"] -> "a, b and c" */
export function formatList(items: string[]): string {
  if (items.length <= 1) {
    return items[0] ?? "";
  }
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function formatMediums(mediums: Medium[]): string {
  return formatList(mediums.map((medium) => MEDIUM_LABELS[medium]));
}

export function formatLkr(amount: number): string {
  return `LKR ${numberFormatter.format(amount)}`;
}

/** Returns null when the tutor did not give a fee. */
export function formatFeeRange(min: number | null, max: number | null): string | null {
  if (min !== null && max !== null && min !== max) {
    return `${formatLkr(min)} – ${numberFormatter.format(max)}`;
  }
  const single = min ?? max;
  return single === null ? null : formatLkr(single);
}

/** "0771234567" or "+94 77 123 4567" -> "94771234567" (digits only, with country code). */
export function toInternationalDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith(SRI_LANKA_COUNTRY_CODE)) {
    return digits;
  }
  if (digits.startsWith("0")) {
    return `${SRI_LANKA_COUNTRY_CODE}${digits.slice(1)}`;
  }
  return `${SRI_LANKA_COUNTRY_CODE}${digits}`;
}

/** "0771234567" -> "077 123 4567" for display. */
export function formatPhone(phone: string): string {
  const local = `0${toInternationalDigits(phone).slice(SRI_LANKA_COUNTRY_CODE.length)}`;
  if (local.length !== 10) {
    return phone;
  }
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

export function telHref(phone: string): string {
  return `tel:+${toInternationalDigits(phone)}`;
}

export function whatsappHref(phone: string, message: string): string {
  return `https://wa.me/${toInternationalDigits(phone)}?text=${encodeURIComponent(message)}`;
}

/** WhatsApp "share" link: opens the chat picker with the text filled in (no number needed). */
export function whatsappShareHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return `${first}${last}`.toUpperCase();
}
