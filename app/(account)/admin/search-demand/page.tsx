import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { errorMessage } from "@/lib/db";
import { searchPath } from "@/lib/routes";
import { isBackendConfigured } from "@/lib/db/env";

export const metadata: Metadata = { title: "Admin: search demand" };

/** Searches with this many results or fewer count as unmet demand. */
const FEW_RESULTS = 2;
const ROW_LIMIT = 100;

type DemandRow = {
  query: string;
  searches: number;
  latest_result_count: number;
  last_searched: string;
};

export default function AdminSearchDemandPage() {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/search-demand" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SearchDemand />
      </Suspense>
    </div>
  );
}

async function SearchDemand() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db } = await requireAdmin();
  let rows: DemandRow[];
  try {
    rows = await db.many<DemandRow>(
      `select query, searches, latest_result_count, last_searched
       from public.search_demand_30d order by searches desc limit 500`,
    );
  } catch (error) {
    return <p className="text-sm text-destructive">Could not load: {errorMessage(error)}</p>;
  }
  const unmet = rows.filter((row) => row.latest_result_count <= FEW_RESULTS).slice(0, ROW_LIMIT);

  return (
    <>
      <p className="text-sm text-muted-foreground">
        What visitors typed into site search in the last 30 days. Searches with few or no tutors
        show where to recruit tutors next: each one is a town, subject or exam that parents want and
        the site cannot serve yet.
      </p>
      <Panel title={`Few or no results (${unmet.length})`}>
        <DemandTable rows={unmet} />
      </Panel>
      <Panel title="Top searches">
        <DemandTable rows={rows.slice(0, ROW_LIMIT)} />
      </Panel>
    </>
  );
}

function DemandTable({ rows }: { rows: DemandRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-muted-foreground">
          <tr>
            <th scope="col" className="py-1.5 pr-3 font-medium">
              Search
            </th>
            <th scope="col" className="py-1.5 pr-3 text-right font-medium">
              Times
            </th>
            <th scope="col" className="py-1.5 pr-3 text-right font-medium">
              Results
            </th>
            <th scope="col" className="py-1.5 font-medium max-sm:hidden">
              Last
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={row.query}>
              <td className="py-1.5 pr-3">
                <Link href={searchPath(row.query)} className="hover:underline">
                  {row.query}
                </Link>
              </td>
              <td className="py-1.5 pr-3 text-right tabular-nums">{row.searches}</td>
              <td
                className={
                  row.latest_result_count === 0
                    ? "py-1.5 pr-3 text-right font-medium text-destructive tabular-nums"
                    : "py-1.5 pr-3 text-right tabular-nums"
                }
              >
                {row.latest_result_count}
              </td>
              <td className="py-1.5 text-muted-foreground max-sm:hidden">{row.last_searched}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
