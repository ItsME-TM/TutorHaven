import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/** Sign-in, tutor dashboard and admin: same header and footer, never indexed. */
export const metadata = { robots: { index: false, follow: false } };

export default function AccountLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-4 md:py-6">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
