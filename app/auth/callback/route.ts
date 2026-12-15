import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next";
import { getSession } from "@/lib/auth";

/**
 * Where Google sign-in and magic links land. The proxy has already swapped the
 * one-time verifier for a session cookie by the time this runs, so all that is
 * left is to continue to ?next= (default /dashboard), or back to the login page
 * if the link had expired.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));

  if (!searchParams.get("error") && (await getSession())) {
    return NextResponse.redirect(new URL(next, origin));
  }

  return NextResponse.redirect(
    new URL(`/login?error=callback&next=${encodeURIComponent(next)}`, origin),
  );
}
