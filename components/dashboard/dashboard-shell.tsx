import Link from "next/link";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/(account)/login/actions";
import { GLASS_CARD } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export function DashboardHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
          Tutor dashboard
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {children}
      </div>
      <form action={signOut}>
        <Button type="submit" variant="ghost" size="sm">
          <LogOut aria-hidden />
          Sign out
        </Button>
      </form>
    </header>
  );
}

export function Panel({
  id,
  title,
  children,
  className,
}: {
  id?: string;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn(GLASS_CARD, "flex scroll-mt-20 flex-col gap-3 p-4 sm:p-5", className)}
    >
      {title && <h2 className="text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}
