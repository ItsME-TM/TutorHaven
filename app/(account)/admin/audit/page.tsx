import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Admin: audit log" };

export default function AdminAuditPage() {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/audit" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AuditLog />
      </Suspense>
    </div>
  );
}

async function AuditLog() {
  if (!isSupabaseConfigured) return <NotConnected />;
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("audit_log")
    .select("id, action, target_type, target_id, note, created_at, profiles(email)")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as unknown as {
    id: number;
    action: string;
    target_type: string;
    target_id: string;
    note: string;
    created_at: string;
    profiles: { email: string } | null;
  }[];

  return (
    <Panel title="Last 200 admin actions">
      <ul className="flex flex-col divide-y text-sm">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-0.5 py-2">
            <span>
              <span className="font-medium">{row.action}</span> · {row.target_type}{" "}
              <span className="text-muted-foreground">{row.target_id}</span>
            </span>
            <span className="text-xs text-muted-foreground">
              {new Date(row.created_at).toLocaleString("en-LK")} · {row.profiles?.email ?? "system"}
              {row.note && ` · ${row.note}`}
            </span>
          </li>
        ))}
        {rows.length === 0 && <li className="py-2 text-muted-foreground">Nothing yet.</li>}
      </ul>
    </Panel>
  );
}
