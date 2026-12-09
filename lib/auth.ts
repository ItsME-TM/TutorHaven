import "server-only";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { serverClient } from "@/lib/supabase/server";
import { site } from "@/lib/site";

export type Profile = { id: string; role: "tutor" | "admin"; full_name: string; email: string };

/** The origin the visitor is on (preview deployments included), for auth redirects. */
export async function requestOrigin(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  if (!host) {
    return site.url;
  }
  const protocol =
    headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

/** Signed-in user and profile, or null. Reads cookies: call inside <Suspense>. */
export async function getSession() {
  if (!isSupabaseConfigured) {
    return null;
  }
  const supabase = await serverClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return null;
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, email")
    .eq("id", user.id)
    .maybeSingle<Profile>();
  return {
    supabase,
    user,
    profile: profile ?? {
      id: user.id,
      role: "tutor" as const,
      full_name: "",
      email: user.email ?? "",
    },
  };
}

export async function requireSession(nextPath = "/dashboard") {
  const session = await getSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return session;
}

/** Admins only. Everyone else gets a 404, so the admin area is not advertised. */
export async function requireAdmin() {
  const session = await requireSession("/admin");
  if (session.profile.role !== "admin") {
    notFound();
  }
  return session;
}
