"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { FormMessage } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/app/(account)/dashboard/actions";
import { cn } from "@/lib/utils";

type ActionFormProps = {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  submitLabel: string;
  children?: ReactNode;
  className?: string;
  variant?: "default" | "outline" | "destructive";
};

/**
 * Form for a Server Action that shows its errors and a pending state. It submits
 * by hand because React clears a <form action> afterwards, which would throw
 * away everything the tutor typed when one field has a mistake.
 */
export function ActionForm({ action, submitLabel, children, className, variant }: ActionFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => formAction(form));
  }

  return (
    <form action={formAction} onSubmit={onSubmit} className={cn("flex flex-col gap-4", className)}>
      {children}
      {/* Next to the button, so it is on screen after a tap on a phone. */}
      {state.errors && state.errors.length > 0 && (
        <FormMessage>
          {state.errors.length === 1 ? (
            state.errors[0]
          ) : (
            <ul className="list-disc pl-4">
              {state.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
        </FormMessage>
      )}
      {state.message && <FormMessage tone="success">{state.message}</FormMessage>}
      <Button
        type="submit"
        size="lg"
        variant={variant}
        disabled={pending}
        className="h-11 w-full sm:w-fit sm:px-6"
      >
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {submitLabel}
      </Button>
    </form>
  );
}
