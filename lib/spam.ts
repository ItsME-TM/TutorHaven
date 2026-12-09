import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { headers } from "next/headers";

/**
 * Spam protection for the public forms (report, enquiry, review):
 * - Cloudflare Turnstile, only when NEXT_PUBLIC_TURNSTILE_SITE_KEY and
 *   TURNSTILE_SECRET_KEY are set (otherwise the check passes).
 * - A per-visitor hourly limit, using a salted hash of the IP address that
 *   changes every day, so no raw IP is ever stored.
 */

export const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const turnstileSecret = process.env.TURNSTILE_SECRET_KEY ?? "";

export const isTurnstileConfigured = turnstileSiteKey !== "" && turnstileSecret !== "";

/** Field name the Turnstile widget adds to the form. */
export const TURNSTILE_FIELD = "cf-turnstile-response";

export async function clientIp(): Promise<string> {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headerList.get("x-real-ip") || "";
}

export function hashIp(ip: string, salt: string, day = new Date()): string {
  if (!ip) {
    return "";
  }
  const date = day.toISOString().slice(0, 10);
  return createHash("sha256").update(`${date}|${salt}|${ip}`).digest("hex");
}

/** Salt for hashIp. Falls back to the service-role key so no extra setup is required. */
export function ipHashSalt(): string {
  return (
    process.env.IP_HASH_SALT ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_SECRET_KEY ??
    ""
  );
}

export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  if (!isTurnstileConfigured) {
    return true;
  }
  if (!token) {
    return false;
  }
  try {
    const body = new URLSearchParams({ secret: turnstileSecret, response: token });
    if (ip) body.set("remoteip", ip);
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch (error) {
    console.error("Turnstile check failed", error);
    return false;
  }
}

/** Hourly limit per visitor and form. */
export const HOURLY_LIMIT = { enquiries: 5, reviews: 3, reports: 5 } as const;

/** True when this visitor already sent `limit` rows to `table` in the last hour. */
export async function overHourlyLimit(
  db: SupabaseClient,
  table: keyof typeof HOURLY_LIMIT,
  ipHash: string,
): Promise<boolean> {
  if (!ipHash) {
    return false;
  }
  const since = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await db
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  return (count ?? 0) >= HOURLY_LIMIT[table];
}

/** Runs the captcha and rate limit for a public form. */
export async function checkPublicForm(
  db: SupabaseClient,
  table: keyof typeof HOURLY_LIMIT,
  form: FormData,
): Promise<{ ok: true; ipHash: string } | { ok: false; reason: "captcha" | "limit" }> {
  const ip = await clientIp();
  const ipHash = hashIp(ip, ipHashSalt());
  const token = form.get(TURNSTILE_FIELD);
  if (!(await verifyTurnstile(typeof token === "string" ? token : "", ip))) {
    return { ok: false, reason: "captcha" };
  }
  if (await overHourlyLimit(db, table, ipHash)) {
    return { ok: false, reason: "limit" };
  }
  return { ok: true, ipHash };
}

/** Messages for the ?invalid= codes that every public form shares. */
export const SPAM_MESSAGES = {
  captcha: 'Please complete the "I am human" check and send again.',
  limit: "You have sent several forms in the last hour. Please try again later.",
  save: "Could not send right now. Please try again.",
  default: "Please check the form and try again.",
} as const;
