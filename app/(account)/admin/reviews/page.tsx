import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { ReviewModeration, type AdminReviewRow } from "@/components/admin/review-moderation";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Admin: reviews" };

export default function AdminReviewsPage() {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/reviews" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Reviews />
      </Suspense>
    </div>
  );
}

const COLUMNS = "*, tutors(display_name, slug)";

async function Reviews() {
  if (!isSupabaseConfigured) return <NotConnected />;
  const { supabase } = await requireAdmin();
  const [pending, recent] = await Promise.all([
    supabase.from("reviews").select(COLUMNS).eq("status", "pending").order("created_at").limit(100),
    supabase
      .from("reviews")
      .select(COLUMNS)
      .neq("status", "pending")
      .order("moderated_at", { ascending: false })
      .limit(30),
  ]);
  const pendingRows = (pending.data ?? []) as AdminReviewRow[];

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Approve only reviews that read like a real student or parent. Check the private contact if a
        review looks fake, and reject reviews that a tutor seems to have written about themselves.
      </p>
      <Panel title={`Waiting for review (${pendingRows.length})`}>
        <ReviewModeration reviews={pendingRows} back="/admin/reviews" showTutor />
      </Panel>
      <Panel title="Recently decided">
        <ReviewModeration
          reviews={(recent.data ?? []) as AdminReviewRow[]}
          back="/admin/reviews"
          showTutor
        />
      </Panel>
    </>
  );
}
