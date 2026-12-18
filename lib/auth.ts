import "server-only";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { isBackendConfigured } from "@/lib/db/env";
import { serviceDb, userDb, type Db } from "@/lib/db";
import { neonAuth } from "@/lib/neon-auth";
import { site } from "@/lib/site";

export type Profile = { id: string; role: "tutor" | "admin"; full_name: string; email: string };

/** The signed-in person: `id` is their auth.users uuid that every table points at. */
export type SessionUser = { id: string; email: string };

export type Session = {
  /** Queries as this user (RLS applies). */
  db: Db;
  user: SessionUser;
  profile: Profile;
};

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

type NeonUser = { id: string; email: string; name?: string | null };

const APP_USER_SQL =
  "select id, coalesce(email, '') as email from auth.users where external_id = $1";

/**
 * Finds (or, on first sign-in, creates) the auth.users row for a Neon Auth
 * user. Creating it fires the trigger that adds their profile (role tutor).
 */
export async function appUserFor(neonUser: NeonUser): Promise<SessionUser> {
  const db = serviceDb();
  const existing = await db.one<SessionUser>(APP_USER_SQL, [neonUser.id]);
  if (existing) {
    return existing;
  }
  await db.exec(
    `insert into auth.users (external_id, email, raw_user_meta_data)
     values ($1, $2, jsonb_build_object('full_name', $3::text))
     on conflict (external_id) do nothing`,
    [neonUser.id, neonUser.email, neonUser.name ?? ""],
  );
  const created = await db.one<SessionUser>(APP_USER_SQL, [neonUser.id]);
  if (!created) {
    throw new Error("Could not create the account record.");
  }
  return created;
}

/** Signed-in user and profile, or null. Reads cookies: call inside <Suspense>. */
export async function getSession(): Promise<Session | null> {
  const auth = neonAuth();
  if (!isBackendConfigured || !auth) {
    return null;
  }
  const { data } = await auth.getSession();
  if (!data?.user) {
    return null;
  }
  const user = await appUserFor(data.user);
  const db = userDb(user.id);
  const profile = await db.one<Profile>(
    "select id, role, full_name, email from public.profiles where id = $1",
    [user.id],
  );
  return {
    db,
    user,
    profile: profile ?? { id: user.id, role: "tutor", full_name: "", email: user.email },
  };
}

export async function requireSession(nextPath = "/dashboard"): Promise<Session> {
  const session = await getSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return session;
}

/** Admins only. Everyone else gets a 404, so the admin area is not advertised. */
export async function requireAdmin(): Promise<Session> {
  const session = await requireSession("/admin");
  if (session.profile.role !== "admin") {
    notFound();
  }
  return session;
}
