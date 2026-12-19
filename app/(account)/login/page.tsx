import type { Metadata } from "next";
import { Suspense } from "react";
import { Mail } from "lucide-react";
import { Field, FormMessage, NotConnected, TextInput } from "@/components/forms/fields";
import { PendingButton } from "@/components/forms/pending-button";
import { Skeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/safe-next";
import { site } from "@/lib/site";
import { isBackendConfigured } from "@/lib/db/env";
import { GLASS_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { sendMagicLink, signInWithGoogle } from "./actions";

export const metadata: Metadata = {
  title: "Tutor sign in",
  alternates: { canonical: "/login" },
};

const ERRORS: Record<string, string> = {
  email: "Enter a valid email address.",
  send: "We could not send the email. Wait a minute and try again.",
  google: "Google sign-in did not start. Try again or use your email.",
  callback: "That sign-in link has expired or was already used. Ask for a new one.",
  other_browser:
    "Open the sign-in link in the same browser where you asked for it. Ask for a new one and try again there.",
  not_configured: "Sign-in is not connected yet.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">Sign in to {site.name}</h1>
      <p className="text-muted-foreground">
        For tutors: create or edit your free profile. Parents do not need an account.
      </p>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <LoginForms searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginForms({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const next = safeNextPath(first(params.next));
  const error = first(params.error);

  if (!isBackendConfigured) {
    return <NotConnected />;
  }

  if (first(params.sent)) {
    return (
      <FormMessage tone="success">
        Check your email for a sign-in link. It works once and expires after 5 minutes, so open the
        newest email.
      </FormMessage>
    );
  }

  return (
    <div className={cn(GLASS_CARD, "flex flex-col gap-5 p-5")}>
      {error && <FormMessage>{ERRORS[error] ?? "Sign-in failed. Try again."}</FormMessage>}

      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <PendingButton
          variant="outline"
          size="lg"
          className="h-11 w-full"
          pendingLabel="Opening Google…"
        >
          <GoogleIcon />
          Continue with Google
        </PendingButton>
      </form>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      <form action={sendMagicLink} className="flex flex-col gap-3">
        <input type="hidden" name="next" value={next} />
        <Field label="Email" hint="We email you a one-time sign-in link. No password needed.">
          <TextInput type="email" name="email" required autoComplete="email" inputMode="email" />
        </Field>
        <PendingButton size="lg" className="h-11 w-full" pendingLabel="Sending your link…">
          <Mail aria-hidden />
          Email me a sign-in link
        </PendingButton>
      </form>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}
