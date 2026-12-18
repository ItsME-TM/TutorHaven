import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { isBackendConfigured } from "@/lib/db/env";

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
  if (!isBackendConfigured) return <NotConnected />;
  const { db } = await requireAdmin();
  const rows = await db.many<{
    id: number;
    action: string;
    target_type: string;
    target_id: string;
    note: string;
    created_at: string;
    email: string | null;
  }>(
    `select a.id, a.action, a.target_type, a.target_id, a.note, a.created_at, p.email
     from public.audit_log a left join public.profiles p on p.id = a.actor_id
     order by a.created_at desc
     limit 200`,
  );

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
              {new Date(row.created_at).toLocaleString("en-LK")} · {row.email ?? "system"}
              {row.note && ` · ${row.note}`}
            </span>
          </li>
        ))}
        {rows.length === 0 && <li className="py-2 text-muted-foreground">Nothing yet.</li>}
      </ul>
    </Panel>
  );
}
