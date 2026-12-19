import { Loader2 } from "lucide-react";

/**
 * Full-width "please wait" message for steps that take a moment, such as
 * finishing a sign-in. Server-rendered, no client JS: the spinner is CSS.
 */
export function SigningIn({
  title = "Signing you in…",
  detail = "This takes a few seconds. Please keep this page open.",
}: {
  title?: string;
  detail?: string;
}) {
  return (
    <div
      className="mx-auto flex w-full max-w-md flex-col items-center gap-3 py-16 text-center"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      <p className="text-lg font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}
