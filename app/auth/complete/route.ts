import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next";
import { getSession } from "@/lib/auth";
import { redeemSessionVerifier } from "@/lib/redeem-verifier";
import { diagnoseCallback } from "@/lib/sign-in-callback";

/**
 * Finishes Google sign-in and magic links. Neon Auth sends people to
 * /auth/callback, which shows a "Signing you in…" screen and then loads this
 * route, so the browser never sits on a blank page. When the proxy has already
 * swapped the one-time verifier for a session cookie, continue to ?next=
 * (default /dashboard). Email links arrive without the challenge cookie the
 * proxy looks for, so the verifier is redeemed here instead, through the
 * site's own /api/auth proxy, as Neon Auth's browser client does. Anything
 * else goes back to the login page, with the reason in the server log.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));

  if (!searchParams.get("error") && (await getSession())) {
    return NextResponse.redirect(new URL(next, origin));
  }

  const verifier = searchParams.get("neon_auth_session_verifier");
  if (!searchParams.get("error") && verifier) {
    const result = await redeemSessionVerifier(
      verifier,
      origin,
      request.headers.get("cookie"),
      request.headers.get("user-agent"),
    );
    if (result?.ok) {
      const response = NextResponse.redirect(new URL(next, origin));
      for (const cookie of result.setCookies) {
        response.headers.append("Set-Cookie", cookie);
      }
      return response;
    }
    console.warn("Sign-in verifier not redeemed", {
      status: result?.status,
      code: result?.code,
    });
  }

  const diagnosis = diagnoseCallback(
    searchParams,
    request.cookies.getAll().map((cookie) => cookie.name),
  );
  console.warn("Sign-in callback failed", {
    host: request.nextUrl.host,
    ...diagnosis,
  });

  return NextResponse.redirect(
    new URL(`/login?error=${diagnosis.loginError}&next=${encodeURIComponent(next)}`, origin),
  );
}
