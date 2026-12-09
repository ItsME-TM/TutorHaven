"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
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

/** Form for a Server Action that shows its errors and a pending state. */
export function ActionForm({ action, submitLabel, children, className, variant }: ActionFormProps) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={cn("flex flex-col gap-4", className)}>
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
      {children}
      <SubmitButton label={submitLabel} variant={variant} />
    </form>
  );
}

function SubmitButton({ label, variant }: { label: string; variant?: ActionFormProps["variant"] }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      variant={variant}
      disabled={pending}
      className="h-11 w-full sm:w-fit sm:px-6"
    >
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {label}
    </Button>
  );
}
