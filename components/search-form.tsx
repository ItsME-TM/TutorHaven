import { Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { getSearchIdeas } from "@/lib/data";
import { cn } from "@/lib/utils";

const IDEAS_LIST_ID = "search-ideas";

/**
 * One box for subject, town or name. A plain HTML GET form to /search with a
 * native <datalist> for suggestions, so it needs no client JavaScript.
 */
export async function SearchForm({
  defaultQuery = "",
  className,
}: {
  defaultQuery?: string;
  className?: string;
}) {
  const ideas = await getSearchIdeas();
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
        list={IDEAS_LIST_ID}
        autoComplete="off"
        enterKeyHint="search"
        defaultValue={defaultQuery}
        placeholder="e.g. maths Kandy, A/L physics"
        className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <datalist id={IDEAS_LIST_ID}>
        {ideas.map((idea) => (
          <option key={idea} value={idea} />
        ))}
      </datalist>
      <button type="submit" className={cn(buttonVariants({ size: "lg" }), "h-11 px-4")}>
        <Search aria-hidden />
        Search
      </button>
    </form>
  );
}
