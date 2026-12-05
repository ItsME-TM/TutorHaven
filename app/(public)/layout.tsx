import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

const IS_DEVELOPMENT = process.env.NODE_ENV !== "production";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {IS_DEVELOPMENT && (
        <p className="border-b border-amber-300/60 bg-amber-50 px-4 py-1 text-center text-xs text-amber-900 print:hidden">
          Development: showing fake sample tutors from local files.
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
