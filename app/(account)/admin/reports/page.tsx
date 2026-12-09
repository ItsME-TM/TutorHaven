import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, StatusBadge } from "@/components/admin/admin-nav";
import { ReportList, type ReportRow } from "@/components/admin/report-list";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Admin: reports" };

export default function AdminReportsPage() {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/reports" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <OpenReports />
      </Suspense>
    </div>
  );
}

type Row = ReportRow & {
  tutor_id: string;
  tutors: { display_name: string; status: string } | null;
};

async function OpenReports() {
  if (!isSupabaseConfigured) return <NotConnected />;
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("reports")
    .select("*, tutors(display_name, status)")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as Row[];

  const byTutor = new Map<string, Row[]>();
  for (const row of rows) {
    byTutor.set(row.tutor_id, [...(byTutor.get(row.tutor_id) ?? []), row]);
  }

  if (byTutor.size === 0) {
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">No open reports.</p>
      </Panel>
    );
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Three open reports hide a profile automatically until you restore it.
      </p>
      {Array.from(byTutor, ([tutorId, reports]) => (
        <Panel key={tutorId}>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/tutors/${tutorId}`} className="font-semibold hover:underline">
              {reports[0].tutors?.display_name ?? "Deleted tutor"}
            </Link>
            {reports[0].tutors && <StatusBadge status={reports[0].tutors.status} />}
            <span className="text-xs text-muted-foreground">{reports.length} open</span>
          </div>
          <ReportList reports={reports} back="/admin/reports" />
        </Panel>
      ))}
    </>
  );
}
