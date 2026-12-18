import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { isAuthConfigured } from "@/lib/db/env";

type NeonAuth = ReturnType<typeof createNeonAuth>;

let instance: NeonAuth | null = null;

/**
 * Neon Auth (managed Better Auth): Google and email magic-link sign-in.
 * Created on first use, so builds and demo mode work without the settings.
 * Returns null when NEON_AUTH_BASE_URL or NEON_AUTH_COOKIE_SECRET is missing.
 */
export function neonAuth(): NeonAuth | null {
  if (!isAuthConfigured) {
    return null;
  }
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL ?? "",
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET ?? "" },
  });
  return instance;
}
