import { NextResponse, type NextRequest } from "next/server";
import { neonAuth } from "@/lib/neon-auth";

/**
 * Runs Neon Auth's middleware: it finishes a Google sign-in (swaps the one-time
 * verifier in the URL for a session cookie), refreshes the session, and sends
 * signed-out visitors from /dashboard and /admin to /login?next=<page>. The
 * admin role itself is checked again in app/(account)/admin/layout.tsx; this
 * is only the first gate.
 */
export async function proxy(request: NextRequest) {
  const auth = neonAuth();
  if (!auth) {
    return NextResponse.next({ request });
  }
  const response = await auth.middleware({ loginUrl: "/login" })(request);

  // Neon Auth keeps the page's own query string on the login redirect; add
  // ?next= so the visitor comes back to the page they asked for.
  const location = response.headers.get("location");
  if (location) {
    const target = new URL(location, request.url);
    if (target.origin === request.nextUrl.origin && target.pathname === "/login") {
      if (!target.searchParams.has("next")) {
        target.searchParams.set("next", request.nextUrl.pathname);
      }
      response.headers.set("location", target.toString());
    }
  }
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/auth/callback", "/auth/complete"],
};
