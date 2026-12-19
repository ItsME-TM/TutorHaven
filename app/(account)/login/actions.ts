"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requestOrigin } from "@/lib/auth";
import { postThroughAuthProxy } from "@/lib/auth-proxy";
import { neonAuth } from "@/lib/neon-auth";
import { safeNextPath } from "@/lib/safe-next";
import { formString } from "@/lib/validation/tutor";

function callbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function sendMagicLink(form: FormData) {
  const next = safeNextPath(formString(form, "next"));
  const email = z.email().safeParse(formString(form, "email").trim().toLowerCase());
  if (!neonAuth()) {
    redirect("/login?error=not_configured");
  }
  if (!email.success) {
    redirect(`/login?error=email&next=${encodeURIComponent(next)}`);
  }

  const result = await postThroughAuthProxy(["sign-in", "magic-link"], {
    email: email.data,
    callbackURL: callbackUrl(await requestOrigin(), next),
  });
  if (!result?.ok) {
    console.error("Magic link failed", {
      status: result?.status,
      code: result?.data?.code,
      message: result?.data?.message,
    });
    redirect(`/login?error=send&next=${encodeURIComponent(next)}`);
  }
  if (!result.cookieNames.some((name) => name.includes("session_challenge"))) {
    console.warn("Magic link sent without a challenge cookie", { cookies: result.cookieNames });
  }
  redirect(`/login?sent=1`);
}

export async function signInWithGoogle(form: FormData) {
  const next = safeNextPath(formString(form, "next"));
  if (!neonAuth()) {
    redirect("/login?error=not_configured");
  }
  const result = await postThroughAuthProxy(["sign-in", "social"], {
    provider: "google",
    callbackURL: callbackUrl(await requestOrigin(), next),
  });
  const url = typeof result?.data?.url === "string" ? result.data.url : null;
  if (!result?.ok || !url) {
    console.error("Google sign-in failed", {
      status: result?.status,
      code: result?.data?.code,
      message: result?.data?.message,
    });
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
