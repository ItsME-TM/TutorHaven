"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requestOrigin } from "@/lib/auth";
import { neonAuth } from "@/lib/neon-auth";
import { safeNextPath } from "@/lib/safe-next";
import { formString } from "@/lib/validation/tutor";

function callbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function sendMagicLink(form: FormData) {
  const next = safeNextPath(formString(form, "next"));
  const email = z.email().safeParse(formString(form, "email").trim().toLowerCase());
  const auth = neonAuth();
  if (!auth) {
    redirect("/login?error=not_configured");
  }
  if (!email.success) {
    redirect(`/login?error=email&next=${encodeURIComponent(next)}`);
  }

  const { error } = await auth.signIn.magicLink({
    email: email.data,
    callbackURL: callbackUrl(await requestOrigin(), next),
  });
  if (error) {
    console.error("Magic link failed", error.message);
    redirect(`/login?error=send&next=${encodeURIComponent(next)}`);
  }
  redirect(`/login?sent=1`);
}

export async function signInWithGoogle(form: FormData) {
  const next = safeNextPath(formString(form, "next"));
  const auth = neonAuth();
  if (!auth) {
    redirect("/login?error=not_configured");
  }
  const { data, error } = await auth.signIn.social({
    provider: "google",
    callbackURL: callbackUrl(await requestOrigin(), next),
  });
  const url = data && "url" in data && typeof data.url === "string" ? data.url : null;
  if (error || !url) {
    console.error("Google sign-in failed", error?.message);
    redirect(`/login?error=google&next=${encodeURIComponent(next)}`);
  }
  redirect(url);
}

export async function signOut() {
  const auth = neonAuth();
  if (auth) {
    await auth.signOut();
  }
  redirect("/");
}
