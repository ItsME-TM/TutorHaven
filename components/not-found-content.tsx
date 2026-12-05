import Link from "next/link";
import { SearchForm } from "@/components/search-form";

export function NotFoundContent() {
  return (
    <div className="flex flex-col gap-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        This page does not exist, or there are no tutors listed here yet. Try a search instead.
      </p>
      <SearchForm className="max-w-xl" />
      <Link href="/" className="text-sm underline">
        Back to the home page
      </Link>
    </div>
  );
}
