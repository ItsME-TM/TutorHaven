import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, StatusBadge } from "@/components/admin/admin-nav";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected, Select, TextInput } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { TUTOR_STATUSES } from "@/lib/data/types";
import { isBackendConfigured } from "@/lib/db/env";

export const metadata: Metadata = { title: "Admin: tutors" };

export default function AdminTutorsPage({ searchParams }: PageProps<"/admin/tutors">) {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/tutors" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <TutorTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TutorTable({ searchParams }: Pick<PageProps<"/admin/tutors">, "searchParams">) {
  if (!isBackendConfigured) return <NotConnected />;
  const { db } = await requireAdmin();
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "";
  const query = typeof params.q === "string" ? params.q.trim() : "";

  const statusFilter = (TUTOR_STATUSES as readonly string[]).includes(status) ? status : null;
  const pattern = query ? `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%` : null;
  const rows = await db.many<{
    id: string;
    slug: string;
    display_name: string;
    status: string;
    needs_recheck: boolean;
    completeness: number;
    plan_code: string;
    updated_at: string;
  }>(
    `select id, slug, display_name, status, needs_recheck, completeness, plan_code, updated_at
     from public.tutors
     where ($1::text is null or status = $1)
       and ($2::text is null or display_name ilike $2 or slug ilike $2)
     order by updated_at desc
     limit 200`,
    [statusFilter, pattern],
  );

  return (
    <Panel>
      <form className="flex flex-col gap-2 sm:flex-row" action="/admin/tutors">
        <TextInput name="q" placeholder="Search name or link" defaultValue={query} />
        <Select name="status" defaultValue={status} className="sm:w-44">
          <option value="">All statuses</option>
          {TUTOR_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
        <Button type="submit" size="lg" className="h-10">
          Filter
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        {rows.length} tutors (newest edits first, max 200)
      </p>
      <ul className="flex flex-col divide-y">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <Link href={`/admin/tutors/${row.id}`} className="font-medium hover:underline">
              {row.display_name}
            </Link>
            <StatusBadge status={row.status} />
            {row.needs_recheck && <span className="text-xs text-amber-700">recheck</span>}
            <span className="text-xs text-muted-foreground">
              /{row.slug} · {row.completeness}% · {row.plan_code} ·{" "}
              {new Date(row.updated_at).toLocaleDateString("en-LK")}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
