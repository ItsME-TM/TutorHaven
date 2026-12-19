import type { Metadata } from "next";
import { Suspense } from "react";
import { SigningIn } from "@/components/signing-in";

export const metadata: Metadata = {
  title: "Signing you in",
  robots: { index: false, follow: false },
};

/**
 * Where Google sign-in and magic links land. The proxy may already have
 * swapped a verifier for a session cookie by now. This page shows
 * "Signing you in…" straight away and then moves on to /auth/complete, which
 * finishes the sign-in and redirects, so the visitor never sees a blank page.
 * A meta refresh does the move, so the page needs no client JS.
 */
export default function SignInCallbackPage({ searchParams }: PageProps<"/auth/callback">) {
  return (
    <>
      <SigningIn />
      <Suspense fallback={null}>
        <ContinueToComplete searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ContinueToComplete({
  searchParams,
}: Pick<PageProps<"/auth/callback">, "searchParams">) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (typeof item === "string") {
        query.append(key, item);
      }
    }
  }
  const target = `/auth/complete${query.size ? `?${query.toString()}` : ""}`;
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${target}`} />
      <p className="text-center text-sm text-muted-foreground">
        Not moving on?{" "}
        <a className="underline" href={target}>
          Continue
        </a>
      </p>
    </>
  );
}
