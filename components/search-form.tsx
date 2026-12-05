import { Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Plain HTML GET form to /search: works without any client JavaScript. */
export function SearchForm({
  defaultQuery = "",
  className,
}: {
  defaultQuery?: string;
  className?: string;
}) {
  return (
    <form
      action="/search"
      method="get"
      role="search"
      className={cn("flex w-full gap-2", className)}
    >
      <label htmlFor="search-query" className="sr-only">
        Subject, town or tutor name
      </label>
      <input
        id="search-query"
        name="q"
        type="search"
        defaultValue={defaultQuery}
        placeholder="e.g. maths Kandy, A/L physics"
        className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <button type="submit" className={cn(buttonVariants({ size: "lg" }), "h-11 px-4")}>
        <Search aria-hidden />
        Search
      </button>
    </form>
  );
}
