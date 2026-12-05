import { NotFoundContent } from "@/components/not-found-content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

// For URLs outside the public route group, so it brings its own header and footer.
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </>
  );
}
