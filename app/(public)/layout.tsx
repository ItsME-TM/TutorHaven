import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isDatabaseConfigured } from "@/lib/db/env";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {!isDatabaseConfigured && (
        <p className="border-b border-amber-300/60 bg-amber-50 px-4 py-1 text-center text-xs text-amber-900 print:hidden">
          Demo mode: showing fake sample tutors. Connect the database to show real profiles.
        </p>
      )}
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-4 md:gap-8 md:py-6">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
