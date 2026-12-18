import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { ReviewModeration, type AdminReviewRow } from "@/components/admin/review-moderation";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { isBackendConfigured } from "@/lib/db/env";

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

const SELECT_REVIEWS = `select r.*,
    case when t.id is null then null
      else json_build_object('display_name', t.display_name, 'slug', t.slug)
    end as tutors
  from public.reviews r left join public.tutors t on t.id = r.tutor_id`;

async function Reviews() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db } = await requireAdmin();
  const [pendingRows, recentRows] = await Promise.all([
    db.many<AdminReviewRow>(
      `${SELECT_REVIEWS} where r.status = 'pending' order by r.created_at limit 100`,
    ),
    db.many<AdminReviewRow>(
      `${SELECT_REVIEWS} where r.status <> 'pending'
       order by r.moderated_at desc nulls last limit 30`,
    ),
  ]);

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
        <ReviewModeration reviews={recentRows} back="/admin/reviews" showTutor />
      </Panel>
    </>
  );
}
