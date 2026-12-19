/**
 * Explains why a sign-in callback did not turn into a site session, so the
 * reason shows up in the server logs and the login page can say what to do.
 * Only cookie names are looked at, never their values.
 */

const VERIFIER_PARAM = "neon_auth_session_verifier";
const CHALLENGE_COOKIES = [
  "__Secure-neon-auth.session_challenge",
  "__Secure-neon-auth.session_challange",
];
const SESSION_COOKIE_PREFIX = "__Secure-neon-auth.session_token";

export type CallbackReason =
  "upstream_error" | "missing_challenge_cookie" | "missing_verifier" | "no_session";

export type CallbackDiagnosis = {
  reason: CallbackReason;
  /** The code Neon Auth sent back in ?error=, if any. */
  upstreamError: string | null;
  hasVerifier: boolean;
  hasChallengeCookie: boolean;
  hasSessionCookie: boolean;
  /** Names of the Neon Auth cookies the browser sent (no values). */
  neonCookies: string[];
  /** Which message the login page should show. */
  loginError: "callback" | "other_browser";
};

export function diagnoseCallback(
  searchParams: URLSearchParams,
  cookieNames: string[],
): CallbackDiagnosis {
  const rawError = searchParams.get("error");
  const upstreamError = rawError ? rawError.replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 64) : null;
  const neonCookies = cookieNames.filter((name) => name.includes("neon-auth")).sort();
  const hasVerifier = searchParams.has(VERIFIER_PARAM);
  const hasChallengeCookie = neonCookies.some((name) => CHALLENGE_COOKIES.includes(name));
  const hasSessionCookie = neonCookies.some((name) => name.startsWith(SESSION_COOKIE_PREFIX));

  let reason: CallbackReason;
  if (upstreamError) {
    reason = "upstream_error";
  } else if (hasVerifier && !hasChallengeCookie) {
    reason = "missing_challenge_cookie";
  } else if (!hasVerifier && !hasSessionCookie) {
    reason = "missing_verifier";
  } else {
    reason = "no_session";
  }

  const challengeLost =
    reason === "missing_challenge_cookie" ||
    upstreamError === "SESSION_CHALLENGE_COOKIE_NOT_FOUND" ||
    upstreamError === "SESSION_CHALLENGE_COOKIE_TAMPERED" ||
    upstreamError === "SESSION_CHALLENGE_VALIDATION_FAILED";

  return {
    reason,
    upstreamError,
    hasVerifier,
    hasChallengeCookie,
    hasSessionCookie,
    neonCookies,
    loginError: challengeLost ? "other_browser" : "callback",
  };
}
