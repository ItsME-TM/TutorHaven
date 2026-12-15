import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Plain form controls styled like the rest of the site. Server-rendered, no JS. */

export const INPUT_CLASSES =
  "h-10 w-full rounded-lg border bg-background px-3 text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60 md:text-sm";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-sm", className)}>
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(INPUT_CLASSES, className)} {...props} />;
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(INPUT_CLASSES, "h-auto min-h-28 py-2", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(INPUT_CLASSES, "pr-8", className)} {...props} />;
}

export function Checkbox({
  label,
  className,
  ...props
}: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className={cn("flex items-center gap-2 text-sm", className)}>
      <input type="checkbox" className="size-4 accent-primary" {...props} />
      <span>{label}</span>
    </label>
  );
}

export function FormMessage({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border px-3 py-2 text-sm",
        tone === "error" && "border-destructive/40 bg-destructive/10 text-destructive",
        tone === "success" && "border-primary/40 bg-primary/10 text-primary",
        tone === "info" && "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </div>
  );
}

export function NotConnected() {
  return (
    <FormMessage tone="info">
      Accounts are not available yet: the database and sign-in are not connected. Set DATABASE_URL,
      NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET (see the README).
    </FormMessage>
  );
}
