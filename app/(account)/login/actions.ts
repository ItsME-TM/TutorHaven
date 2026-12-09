"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requestOrigin } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-next";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { serverClient } from "@/lib/supabase/server";
import { formString } from "@/lib/validation/tutor";

function callbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function sendMagicLink(form: FormData) {
  const next = safeNextPath(formString(form, "next"));
  const email = z.email().safeParse(formString(form, "email").trim().toLowerCase());
  if (!isSupabaseConfigured) {
    redirect("/login?error=not_configured");
  }
  if (!email.success) {
    redirect(`/login?error=email&next=${encodeURIComponent(next)}`);
  }

  const supabase = await serverClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { emailRedirectTo: callbackUrl(await requestOrigin(), next), shouldCreateUser: true },
  });
  if (error) {
    console.error("Magic link failed", error.message);
    redirect(`/login?error=send&next=${encodeURIComponent(next)}`);
  }
  redirect(`/login?sent=1`);
}

export async function signInWithGoogle(form: FormData) {
  const next = safeNextPath(formString(form, "next"));
  if (!isSupabaseConfigured) {
    redirect("/login?error=not_configured");
  }
  const supabase = await serverClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(await requestOrigin(), next) },
  });
  if (error || !data.url) {
    console.error("Google sign-in failed", error?.message);
    redirect(`/login?error=google&next=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await serverClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
