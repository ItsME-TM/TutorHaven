import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, StatusBadge } from "@/components/admin/admin-nav";
import { TutorActions } from "@/components/admin/tutor-actions";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { countLiveTutorsByDistrict, getDistricts } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Admin" };

type QueueRow = {
  id: string;
  slug: string;
  display_name: string;
  headline: string;
  status: string;
  needs_recheck: boolean;
  completeness: number;
  updated_at: string;
};

const QUEUE_COLUMNS =
  "id, slug, display_name, headline, status, needs_recheck, completeness, updated_at";

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
}

export default function AdminPage() {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AdminOverview />
      </Suspense>
    </div>
  );
}

async function AdminOverview() {
  if (!isSupabaseConfigured) return <NotConnected />;
  const { supabase } = await requireAdmin();
  const weekAgo = daysAgoIso(7);

  const [
    pending,
    recheck,
    statusRows,
    openReports,
    newThisWeek,
    districtCounts,
    districts,
    pendingReviews,
    pendingVerifications,
  ] = await Promise.all([
    supabase.from("tutors").select(QUEUE_COLUMNS).eq("status", "pending").order("updated_at"),
    supabase
      .from("tutors")
      .select(QUEUE_COLUMNS)
      .eq("status", "live")
      .eq("needs_recheck", true)
      .order("updated_at"),
    supabase.from("tutors").select("status"),
    supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("tutors").select("id", { count: "exact", head: true }).gte("created_at", weekAgo),
    countLiveTutorsByDistrict(),
    getDistricts(),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("verification_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  const byStatus = new Map<string, number>();
  for (const row of (statusRows.data ?? []) as { status: string }[]) {
    byStatus.set(row.status, (byStatus.get(row.status) ?? 0) + 1);
  }
  const districtName = new Map(districts.map((district) => [district.slug, district.nameEn]));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {["pending", "live", "draft", "suspended"].map((status) => (
          <Link
            key={status}
            href={`/admin/tutors?status=${status}`}
            className="rounded-xl border bg-card/85 p-3 hover:border-primary/50"
          >
            <div className="text-2xl font-bold">{byStatus.get(status) ?? 0}</div>
            <div className="text-sm text-muted-foreground capitalize">{status}</div>
          </Link>
        ))}
        <Link
          href="/admin/reports"
          className="rounded-xl border bg-card/85 p-3 hover:border-primary/50"
        >
          <div className="text-2xl font-bold">{openReports.count ?? 0}</div>
          <div className="text-sm text-muted-foreground">Open reports</div>
        </Link>
        <Link
          href="/admin/reviews"
          className="rounded-xl border bg-card/85 p-3 hover:border-primary/50"
        >
          <div className="text-2xl font-bold">{pendingReviews.count ?? 0}</div>
          <div className="text-sm text-muted-foreground">Reviews to check</div>
        </Link>
        <Link
          href="/admin/verification"
          className="rounded-xl border bg-card/85 p-3 hover:border-primary/50"
        >
          <div className="text-2xl font-bold">{pendingVerifications.count ?? 0}</div>
          <div className="text-sm text-muted-foreground">Documents to verify</div>
        </Link>
        <div className="rounded-xl border bg-card/85 p-3">
          <div className="text-2xl font-bold">{newThisWeek.count ?? 0}</div>
          <div className="text-sm text-muted-foreground">Sign-ups this week</div>
        </div>
      </div>

      <Queue
        title="Waiting for review"
        rows={(pending.data ?? []) as QueueRow[]}
        empty="Nothing to review."
      />
      <Queue
        title="Live profiles with edits to recheck"
        rows={(recheck.data ?? []) as QueueRow[]}
        empty="No edits to recheck."
      />

      <Panel title="Live tutors by district">
        {districtCounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No live tutors yet.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
            {[...districtCounts]
              .sort((a, b) => b.count - a.count)
              .map((item) => (
                <li key={item.slug} className="flex justify-between">
                  <span>{districtName.get(item.slug) ?? item.slug}</span>
                  <span className="font-medium">{item.count}</span>
                </li>
              ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function Queue({ title, rows, empty }: { title: string; rows: QueueRow[]; empty: string }) {
  return (
    <Panel title={`${title} (${rows.length})`}>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-col gap-3 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/admin/tutors/${row.id}`} className="font-medium hover:underline">
                  {row.display_name}
                </Link>
                <StatusBadge status={row.status} />
                <span className="text-xs text-muted-foreground">{row.completeness}% complete</span>
              </div>
              <p className="text-sm text-muted-foreground">{row.headline}</p>
              <TutorActions
                id={row.id}
                status={row.status}
                needsRecheck={row.needs_recheck}
                back="/admin"
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
