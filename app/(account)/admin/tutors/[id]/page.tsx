import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminNav, StatusBadge } from "@/components/admin/admin-nav";
import { TutorActions } from "@/components/admin/tutor-actions";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { FormMessage, NotConnected } from "@/components/forms/fields";
import { TutorAvatar } from "@/components/tutor-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { getLevels, getSubjects, getTowns } from "@/lib/data";
import { CLASS_TYPE_LABELS, formatFeeRange, formatMediums } from "@/lib/format";
import { tutorPath } from "@/lib/routes";
import { isBackendConfigured } from "@/lib/db/env";
import { photoPublicUrl } from "@/lib/storage-env";
import type { ClassType, Medium } from "@/lib/data/types";
import { ReportList, type ReportRow } from "@/components/admin/report-list";
import type { TutorLocationRow, TutorRow } from "@/lib/data/db-source";
import { ReviewModeration, type AdminReviewRow } from "@/components/admin/review-moderation";
import { VerifiedBadge } from "@/components/verified-badge";
import { Button } from "@/components/ui/button";
import { revokeVerification } from "@/app/(account)/admin/actions";
import { bioFlags } from "@/lib/moderation";

export const metadata: Metadata = { title: "Admin: tutor" };

type AdminTutorRow = TutorRow & {
  user_id: string;
  reject_reason: string | null;
  needs_recheck: boolean;
  profiles: { email: string; full_name: string; created_at: string } | null;
};

export default function AdminTutorPage({ params, searchParams }: PageProps<"/admin/tutors/[id]">) {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/tutors" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <TutorDetail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TutorDetail({ params, searchParams }: PageProps<"/admin/tutors/[id]">) {
  if (!isBackendConfigured) return <NotConnected />;
  const { db } = await requireAdmin();
  const { id } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const [tutor, subjectRows, locationRows, reports, reviews, stats, subjects, levels, towns] =
    await Promise.all([
      db.one<AdminTutorRow>(
        `select t.*,
         case when p.id is null then null
           else json_build_object(
             'email', p.email, 'full_name', p.full_name, 'created_at', p.created_at)
         end as profiles
       from public.tutors t left join public.profiles p on p.id = t.user_id
       where t.id = $1`,
        [id],
      ),
      db.many<{ subject_id: number; level_id: number }>(
        "select subject_id, level_id from public.tutor_subjects where tutor_id = $1",
        [id],
      ),
      db.many<TutorLocationRow & { id: string }>(
        "select * from public.tutor_locations where tutor_id = $1 order by sort",
        [id],
      ),
      db.many<ReportRow>(
        "select * from public.reports where tutor_id = $1 order by created_at desc",
        [id],
      ),
      db.many<AdminReviewRow>(
        "select * from public.reviews where tutor_id = $1 order by created_at desc",
        [id],
      ),
      db.one<{ views: number; calls: number; whatsapps: number; enquiries: number }>(
        "select * from public.tutor_stats($1, 30)",
        [id],
      ),
      getSubjects(),
      getLevels(),
      getTowns(),
    ]);
  if (!tutor) notFound();

  const subjectName = new Map(subjects.map((item) => [item.id, item.nameEn]));
  const levelName = new Map(levels.map((item) => [item.id, item.nameEn]));
  const townName = new Map(towns.map((item) => [item.id, item.nameEn]));
  const back = `/admin/tutors/${id}`;
  const fees = formatFeeRange(tutor.fee_min_lkr, tutor.fee_max_lkr);
  const flags = bioFlags(
    `${tutor.headline}\n${tutor.bio}`,
    [tutor.phone_public, tutor.whatsapp ?? ""].filter(Boolean),
  );

  return (
    <>
      {error === "reason" && <FormMessage>Choose a reason or write a note to reject.</FormMessage>}
      {error === "save" && <FormMessage>Could not save. Try again.</FormMessage>}
      <Panel>
        <div className="flex items-center gap-3">
          <TutorAvatar
            name={tutor.display_name}
            photoUrl={photoPublicUrl(tutor.photo_path)}
            size={64}
          />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{tutor.display_name}</h2>
              <StatusBadge status={tutor.status} />
              {tutor.verified_at && <VerifiedBadge />}
            </div>
            <p className="text-sm text-muted-foreground">{tutor.headline}</p>
            <p className="text-xs text-muted-foreground">
              {tutor.profiles?.email} · /{tutor.slug} · {tutor.completeness}% complete
              {tutor.status === "live" && (
                <>
                  {" · "}
                  <Link href={tutorPath(tutor.slug)} className="underline">
                    public page
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
        {tutor.reject_reason && (
          <FormMessage tone="info">Last reason: {tutor.reject_reason}</FormMessage>
        )}
        <TutorActions
          id={tutor.id}
          status={tutor.status}
          needsRecheck={tutor.needs_recheck}
          back={back}
        />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Profile">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Phone</dt>
            <dd>{tutor.phone_public || "–"}</dd>
            <dt className="text-muted-foreground">WhatsApp</dt>
            <dd>{tutor.whatsapp || "–"}</dd>
            <dt className="text-muted-foreground">Medium</dt>
            <dd>{formatMediums(tutor.mediums as Medium[]) || "–"}</dd>
            <dt className="text-muted-foreground">Classes</dt>
            <dd>
              {(tutor.class_types as ClassType[])
                .map((type) => CLASS_TYPE_LABELS[type])
                .join(", ") || "–"}
            </dd>
            <dt className="text-muted-foreground">Fees</dt>
            <dd>{fees ?? "–"}</dd>
            <dt className="text-muted-foreground">Experience</dt>
            <dd>{tutor.years_experience ?? "–"} years</dd>
            <dt className="text-muted-foreground">Links</dt>
            <dd className="break-all">
              {[tutor.facebook_url, tutor.youtube_url].filter(Boolean).join(" · ") || "–"}
            </dd>
            <dt className="text-muted-foreground">Last 30 days</dt>
            <dd>
              {stats?.views ?? 0} views · {stats?.calls ?? 0} calls · {stats?.whatsapps ?? 0}{" "}
              WhatsApp · {stats?.enquiries ?? 0} messages
            </dd>
          </dl>
          <h3 className="text-sm font-medium">Qualifications</h3>
          <p className="text-sm whitespace-pre-line">{tutor.qualifications || "–"}</p>
          <h3 className="text-sm font-medium">Timetable</h3>
          <p className="text-sm whitespace-pre-line">{tutor.timetable || "–"}</p>
        </Panel>
        <Panel title="Bio">
          {flags.length > 0 && (
            <FormMessage>
              <ul className="list-disc pl-4">
                {flags.map((flag) => (
                  <li key={flag}>{flag}</li>
                ))}
              </ul>
            </FormMessage>
          )}
          <p className="text-sm whitespace-pre-line">{tutor.bio || "–"}</p>
          <p className="text-xs text-muted-foreground">{tutor.bio.length} characters</p>
        </Panel>
        <Panel title="Subjects">
          <ul className="text-sm">
            {subjectRows.map((item) => (
              <li key={`${item.subject_id}-${item.level_id}`}>
                {subjectName.get(item.subject_id)} · {levelName.get(item.level_id)}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Locations (admin view, includes private addresses)">
          <ul className="flex flex-col gap-1 text-sm">
            {locationRows.map((item) => (
              <li key={item.id}>
                {townName.get(item.town_id)}
                {item.venue_name && ` · ${item.venue_name}`}
                {item.address_line && ` · ${item.address_line}`}
                {item.is_home_visit && " · home visits"}
                {item.show_exact_location ? " · public pin" : " · town-centre pin"}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {tutor.verified_at && (
        <Panel title="Verified badge">
          <p className="text-sm text-muted-foreground">
            Verified on {new Date(tutor.verified_at).toLocaleDateString("en-LK")}.
          </p>
          <form action={revokeVerification}>
            <input type="hidden" name="id" value={tutor.id} />
            <input type="hidden" name="back" value={back} />
            <Button type="submit" size="sm" variant="outline">
              Remove badge
            </Button>
          </form>
        </Panel>
      )}

      <Panel title={`Reviews (${reviews.length})`}>
        <ReviewModeration reviews={reviews} back={back} />
      </Panel>

      <Panel title={`Reports (${reports.length})`}>
        <ReportList reports={reports} back={back} />
      </Panel>
    </>
  );
}
