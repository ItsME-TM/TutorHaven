import "server-only";
import { cookies, headers } from "next/headers";
import { requestOrigin } from "@/lib/auth";
import { neonAuth } from "@/lib/neon-auth";
import { parseSetCookie } from "@/lib/set-cookie";

const FORWARDED_HEADERS = ["cookie", "user-agent", "referer", "accept-language"];

export type AuthProxyResult = {
  ok: boolean;
  status: number;
  data: Record<string, unknown> | null;
  /** Names of the cookies Neon Auth set (never their values). */
  cookieNames: string[];
};

/**
 * Sends a sign-in request through this site's own /api/auth proxy, the same
 * way Neon Auth's browser client does, and copies the cookies it sets (such as
 * the session challenge cookie the email link needs) onto this response.
 * Calling Neon Auth's server API directly skips that challenge cookie, which
 * left email links landing on "open in the same browser".
 */
export async function postThroughAuthProxy(
  path: string[],
  body: Record<string, unknown>,
): Promise<AuthProxyResult | null> {
  const auth = neonAuth();
  if (!auth) {
    return null;
  }
  const incoming = await headers();
  const origin = await requestOrigin();
  const forward = new Headers({ "content-type": "application/json", origin });
  for (const name of FORWARDED_HEADERS) {
    const value = incoming.get(name);
    if (value) {
      forward.set(name, value);
    }
  }

  const request = new Request(`${origin}/api/auth/${path.join("/")}`, {
    method: "POST",
    headers: forward,
    body: JSON.stringify(body),
  });
  const response = await auth.handler().POST(request, { params: Promise.resolve({ path }) });

  const jar = await cookies();
  const cookieNames: string[] = [];
  for (const header of response.headers.getSetCookie()) {
    const cookie = parseSetCookie(header);
    if (cookie) {
      jar.set(cookie);
      cookieNames.push(cookie.name);
    }
  }

  let data: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = await response.json();
    data = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    data = null;
  }
  return { ok: response.ok, status: response.status, data, cookieNames };
}
