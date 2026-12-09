import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next";
import { serverClient } from "@/lib/supabase/server";

/**
 * Where Google sign-in and magic links land. Swaps the one-time code for a
 * session cookie, then continues to ?next= (default /dashboard).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  if (code) {
    const supabase = await serverClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
    console.error("Auth callback failed", error.message);
  }

  return NextResponse.redirect(
    new URL(`/login?error=callback&next=${encodeURIComponent(next)}`, origin),
  );
}
