/**
 * Neon settings. Without DATABASE_URL the app runs in demo mode on the local
 * sample data (lib/data/sample-tutors.ts), and the sign-in, dashboard and admin
 * areas show a "not connected" notice instead.
 *
 * Sign-in also needs NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET (at least
 * 32 characters); see lib/auth/neon.ts.
 */
/**
 * Neon's connection string says sslmode=require. pg checks the server's certificate for it today,
 * but says a later version won't, and logs a warning. Asking for verify-full keeps the check.
 */
export function withVerifiedSsl(url: string): string {
  if (/[?&]uselibpqcompat=true\b/.test(url)) return url;
  return url.replace(/([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}

export const databaseUrl = withVerifiedSsl(process.env.DATABASE_URL ?? "");

export const isDatabaseConfigured = databaseUrl !== "";

const authBaseUrl = process.env.NEON_AUTH_BASE_URL ?? "";
const authCookieSecret = process.env.NEON_AUTH_COOKIE_SECRET ?? "";

export const isAuthConfigured = authBaseUrl !== "" && authCookieSecret.length >= 32;

/** Database and sign-in are both set up: accounts, dashboard and admin work. */
export const isBackendConfigured = isDatabaseConfigured && isAuthConfigured;
