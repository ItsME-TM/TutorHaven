import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next";
import { getSession } from "@/lib/auth";
import { diagnoseCallback } from "@/lib/sign-in-callback";

/**
 * Where Google sign-in and magic links land. The proxy has already swapped the
 * one-time verifier for a session cookie by the time this runs, so all that is
 * left is to continue to ?next= (default /dashboard), or back to the login page
 * if that did not work. When it did not, the reason goes to the server log.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));

  if (!searchParams.get("error") && (await getSession())) {
    return NextResponse.redirect(new URL(next, origin));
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
