"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type PendingButtonProps = Omit<ComponentProps<typeof Button>, "type" | "children"> & {
  children: ReactNode;
  /** Shown with a spinner while the form is sending. */
  pendingLabel: string;
};

/**
 * Submit button that turns into a disabled spinner while its form's Server
 * Action runs, so people can see something is happening and can't send twice.
 */
export function PendingButton({ children, pendingLabel, disabled, ...props }: PendingButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} aria-busy={pending} {...props}>
      {pending ? (
        <>
          <Loader2 className="animate-spin" aria-hidden />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
