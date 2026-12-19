import "server-only";
import { neonAuth } from "@/lib/neon-auth";

const VERIFIER_PARAM = "neon_auth_session_verifier";

export type RedeemResult = {
  ok: boolean;
  status: number;
  code: string | null;
  setCookies: string[];
};

/**
 * Turns the one-time verifier Neon Auth adds to a sign-in link into a session,
 * the way Neon Auth's browser client does: a get-session call through this
 * site's /api/auth proxy with the verifier attached. The proxy's Set-Cookie
 * headers (the session cookie) are returned for the caller's response.
 */
export async function redeemSessionVerifier(
  verifier: string,
  origin: string,
  cookieHeader: string | null,
  userAgent: string | null,
): Promise<RedeemResult | null> {
  const auth = neonAuth();
  if (!auth) {
    return null;
  }
  const url = new URL("/api/auth/get-session", origin);
  url.searchParams.set(VERIFIER_PARAM, verifier);
  const headers = new Headers({ origin });
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }
  if (userAgent) {
    headers.set("user-agent", userAgent);
  }
  const response = await auth.handler().GET(new Request(url, { method: "GET", headers }), {
    params: Promise.resolve({ path: ["get-session"] }),
  });

  let code: string | null = null;
  let hasSession = false;
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object") {
      const record = body as Record<string, unknown>;
      code = typeof record.code === "string" ? record.code : null;
      hasSession = Boolean(record.session);
    }
  } catch {
    // Empty or non-JSON body: treated as no session.
  }
  return {
    ok: response.ok && hasSession,
    status: response.status,
    code,
    setCookies: response.headers.getSetCookie(),
  };
}
