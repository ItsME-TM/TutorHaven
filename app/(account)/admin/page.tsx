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
import type { Queryable } from "@/lib/db";
import { isBackendConfigured } from "@/lib/db/env";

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

async function count(db: Queryable, sql: string): Promise<number> {
  return (await db.one<{ count: number }>(sql))?.count ?? 0;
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
  if (!isBackendConfigured) return <NotConnected />;
  const { db } = await requireAdmin();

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
    messagesToForward,
  ] = await Promise.all([
    db.many<QueueRow>(
      `select ${QUEUE_COLUMNS} from public.tutors where status = 'pending' order by updated_at`,
    ),
    db.many<QueueRow>(
      `select ${QUEUE_COLUMNS} from public.tutors
       where status = 'live' and needs_recheck order by updated_at`,
    ),
    db.many<{ status: string; count: number }>(
      "select status, count(*)::int as count from public.tutors group by status",
    ),
    count(db, "select count(*)::int as count from public.reports where status = 'open'"),
    count(
      db,
      "select count(*)::int as count from public.tutors where created_at >= now() - interval '7 days'",
    ),
    countLiveTutorsByDistrict(),
    getDistricts(),
    count(db, "select count(*)::int as count from public.reviews where status = 'pending'"),
    count(
      db,
      "select count(*)::int as count from public.verification_requests where status = 'pending'",
    ),
    count(
      db,
      `select count(*)::int as count from public.enquiries e
       join public.tutors t on t.id = e.tutor_id
       left join public.profiles p on p.id = t.user_id
       where e.status = 'new' and coalesce(p.email, '') = ''`,
    ),
  ]);

  const byStatus = new Map(statusRows.map((row) => [row.status, row.count]));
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
          <div className="text-2xl font-bold">{openReports}</div>
          <div className="text-sm text-muted-foreground">Open reports</div>
        </Link>
        <Link
          href="/admin/reviews"
          className="rounded-xl border bg-card/85 p-3 hover:border-primary/50"
        >
          <div className="text-2xl font-bold">{pendingReviews}</div>
          <div className="text-sm text-muted-foreground">Reviews to check</div>
        </Link>
        <Link
          href="/admin/verification"
          className="rounded-xl border bg-card/85 p-3 hover:border-primary/50"
        >
          <div className="text-2xl font-bold">{pendingVerifications}</div>
          <div className="text-sm text-muted-foreground">Documents to verify</div>
        </Link>
        <Link
          href="/admin/messages"
          className="rounded-xl border bg-card/85 p-3 hover:border-primary/50"
        >
          <div className="text-2xl font-bold">{messagesToForward}</div>
          <div className="text-sm text-muted-foreground">Messages to forward</div>
        </Link>
        <div className="rounded-xl border bg-card/85 p-3">
          <div className="text-2xl font-bold">{newThisWeek}</div>
          <div className="text-sm text-muted-foreground">Sign-ups this week</div>
        </div>
      </div>

      <Queue title="Waiting for review" rows={pending} empty="Nothing to review." />
      <Queue
        title="Live profiles with edits to recheck"
        rows={recheck}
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
