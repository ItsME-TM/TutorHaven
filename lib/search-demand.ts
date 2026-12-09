import "server-only";
import { adminClient, isAdminClientConfigured } from "@/lib/supabase/admin";

/** Queries shorter than this say nothing useful about demand. */
const MIN_QUERY_LENGTH = 2;

/** "  A/L   Physics " -> "a/l physics": one row per distinct search. */
export function normalizeSearchQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ").toLowerCase().slice(0, 100);
}

/**
 * Counts a site search for the admin search demand report. Stores only the
 * normalised text and the number of results (no IP, user or session).
 * Never throws: a failed log must not break the search page.
 */
export async function recordSearch(query: string, resultCount: number): Promise<void> {
  const normalized = normalizeSearchQuery(query);
  if (!isAdminClientConfigured || normalized.length < MIN_QUERY_LENGTH) {
    return;
  }
  try {
    const { error } = await adminClient().rpc("record_search", {
      p_query: normalized,
      p_result_count: resultCount,
    });
    if (error) console.error("recordSearch", error.message);
  } catch (error) {
    console.error("recordSearch", error);
  }
}
