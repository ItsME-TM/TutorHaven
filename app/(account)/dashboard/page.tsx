import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  BadgeCheck,
  BarChart3,
  CircleHelp,
  Eye,
  Inbox,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  QrCode,
  Shield,
  Star,
} from "lucide-react";
import { StarRating } from "@/components/star-rating";
import { VerifiedBadge } from "@/components/verified-badge";
import { ratingSummary } from "@/lib/reviews";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { EDIT_SECTIONS, editSectionPath } from "@/components/dashboard/edit-tabs";
import { FormMessage, NotConnected } from "@/components/forms/fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { whatsappShareHref } from "@/lib/format";
import { canUse } from "@/lib/plans";
import { absoluteUrl, tutorPath, tutorQrPath, tutorReviewPath, tutorSharePath } from "@/lib/routes";
import { site } from "@/lib/site";
import { isBackendConfigured } from "@/lib/db/env";
import { getOwnTutor, tutorProgress } from "@/lib/tutor-account";
import { parseTutorFaqs } from "@/lib/data/db-source";
import { cn } from "@/lib/utils";
import { submitForReview, withdrawFromReview } from "./actions";

export const metadata: Metadata = { title: "Tutor dashboard" };

const STATUS: Record<string, { label: string; text: string; className: string }> = {
  draft: {
    label: "Draft",
    text: "Only you can see it. Send it for review to go live.",
    className: "bg-muted text-muted-foreground",
  },
  pending: {
    label: "In review",
    text: "We check new profiles by hand, usually within a day. We may WhatsApp you to confirm your number.",
    className: "bg-amber-100 text-amber-900",
  },
  live: {
    label: "Live",
    text: "Your profile is public and listed on Google-friendly pages and the map.",
    className: "bg-primary/15 text-primary",
  },
  rejected: {
    label: "Needs changes",
    text: "Fix the points below and send it for review again.",
    className: "bg-destructive/10 text-destructive",
  },
  suspended: {
    label: "Hidden",
    text: "Your profile is hidden while we review it. Contact us if you think this is a mistake.",
    className: "bg-destructive/10 text-destructive",
  },
};

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Tutor dashboard" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Overview searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Overview({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  if (!isBackendConfigured) return <NotConnected />;
  const params = await searchParams;
  const { db, user, profile } = await requireSession("/dashboard");
  const tutor = await getOwnTutor(db, user.id);
  const isAdmin = profile.role === "admin";

  if (!tutor) {
    // New tutors go straight to the short setup form; admins may only want the admin area.
    if (!isAdmin) redirect("/dashboard/setup");
    return (
      <>
        <AdminLink />
        <Panel title="Create your free profile">
          <p className="text-muted-foreground">
            One short form: your name, phone, subjects and town. You can add the rest later.
          </p>
          <Link
            href="/dashboard/setup"
            className={cn(buttonVariants({ size: "lg" }), "h-11 w-fit px-5")}
          >
            Start
          </Link>
        </Panel>
      </>
    );
  }

  const row = tutor.row;
  const progress = tutorProgress(tutor);
  const status = STATUS[row.status] ?? STATUS.draft;
  const isLive = row.status === "live";
  const profileUrl = absoluteUrl(tutorPath(row.slug));
  const [stats, counts, reviewRows] = await Promise.all([
    db.one<{ views: number; calls: number; whatsapps: number; enquiries: number }>(
      "select * from public.tutor_stats($1, 30)",
      [row.id],
    ),
    db.one<{ new_enquiries: number; pending_verification: number }>(
      `select
         (select count(*)::int from public.enquiries
          where tutor_id = $1 and status = 'new') as new_enquiries,
         (select count(*)::int from public.verification_requests
          where tutor_id = $1 and status = 'pending') as pending_verification`,
      [row.id],
    ),
    db.many<{ rating: number }>("select rating from public.public_reviews where tutor_id = $1", [
      row.id,
    ]),
  ]);
  const rating = ratingSummary(reviewRows);
  const newMessageCount = counts?.new_enquiries ?? 0;
  const pendingVerificationCount = counts?.pending_verification ?? 0;

  return (
    <>
      {params.saved && <FormMessage tone="success">Saved.</FormMessage>}
      {params.created && row.status === "draft" && (
        <FormMessage tone="success">
          Your profile is saved.{" "}
          {progress.missing.length > 0
            ? "Add what is listed below, then send it for review to go live."
            : "Send it for review to go live."}
        </FormMessage>
      )}
      {params.submitted && (
        <FormMessage tone="success">
          Sent for review. We will email you when it is live.
        </FormMessage>
      )}
      {isAdmin && <AdminLink />}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Status">
          <div className="flex items-center gap-2">
            <span className={cn("rounded-full px-3 py-1 text-sm font-medium", status.className)}>
              {status.label}
            </span>
            {row.needs_recheck && isLive && (
              <span className="text-xs text-muted-foreground">Recent edits are being checked.</span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{status.text}</p>
          {row.reject_reason && ["rejected", "suspended"].includes(row.status) && (
            <FormMessage>{row.reject_reason}</FormMessage>
          )}
          {["draft", "rejected"].includes(row.status) && (
            <>
              {progress.missing.length > 0 ? (
                <>
                  <p className="text-sm font-medium">Still needed before you go live:</p>
                  <ul className="flex flex-col gap-2">
                    {progress.missing.map((item) => (
                      <li key={item.what}>
                        <Link
                          href={editSectionPath(item.section)}
                          className={cn(buttonVariants({ size: "lg" }), "h-11 w-full sm:w-fit")}
                        >
                          <Pencil aria-hidden />
                          Add {item.what}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <ActionForm action={submitForReview} submitLabel="Send for review" />
              )}
            </>
          )}
          {row.status === "pending" && (
            <form action={withdrawFromReview}>
              <Button type="submit" variant="outline">
                Withdraw and keep editing
              </Button>
            </form>
          )}
          {isLive && (
            <a href={tutorPath(row.slug)} className="text-sm text-primary hover:underline">
              View your public profile
            </a>
          )}
        </Panel>

        <Panel title={`Profile strength: ${progress.score}%`}>
          <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${progress.score}%` }}
            />
          </div>
          {progress.tips.length > 0 ? (
            <ul className="list-disc pl-5 text-sm text-muted-foreground">
              {progress.tips.slice(0, 4).map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Your profile is complete. Nice work.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {EDIT_SECTIONS.map((section) => (
              <Link
                key={section.slug}
                href={editSectionPath(section.slug)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Pencil aria-hidden />
                {section.label}
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      {canUse(row, "stats") && (
        <Panel title="Last 30 days">
          <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
            <Stat icon={<Eye aria-hidden />} label="Profile views" value={stats?.views ?? 0} />
            <Stat icon={<Phone aria-hidden />} label="Call taps" value={stats?.calls ?? 0} />
            <Stat
              icon={<MessageCircle aria-hidden />}
              label="WhatsApp taps"
              value={stats?.whatsapps ?? 0}
            />
            <Stat icon={<Mail aria-hidden />} label="Messages" value={stats?.enquiries ?? 0} />
          </div>
          {!isLive && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <BarChart3 className="size-3.5" aria-hidden />
              Counting starts when your profile is live.
            </p>
          )}
        </Panel>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Messages">
          <p className="text-sm text-muted-foreground">
            {newMessageCount === 0
              ? "No new messages from parents."
              : `${newMessageCount} new ${newMessageCount === 1 ? "message" : "messages"} from parents.`}
          </p>
          <Link
            href="/dashboard/enquiries"
            className={cn(
              buttonVariants({ variant: newMessageCount > 0 ? "default" : "outline", size: "sm" }),
              "w-fit",
            )}
          >
            <Inbox aria-hidden />
            Open inbox
          </Link>
        </Panel>

        <Panel title="Reviews">
          {rating ? (
            <StarRating summary={rating} className="text-sm" />
          ) : (
            <p className="text-sm text-muted-foreground">
              No reviews yet. Ask past students and parents to write one.
            </p>
          )}
          {isLive && (
            <a
              href={whatsappShareHref(
                `Please review my classes on ${site.name}: ${absoluteUrl(tutorReviewPath(row.slug))}`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-fit")}
            >
              <Star aria-hidden />
              Ask for reviews on WhatsApp
            </a>
          )}
        </Panel>

        <Panel title="Questions parents ask">
          <p className="text-sm text-muted-foreground">
            {parseTutorFaqs(row.faqs).length === 0
              ? "Answer common questions in your own words. They show on your profile and can appear in Google."
              : `${parseTutorFaqs(row.faqs).length} questions answered on your profile.`}
          </p>
          <Link
            href="/dashboard/profile/faqs"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-fit")}
          >
            <CircleHelp aria-hidden />
            Edit questions
          </Link>
        </Panel>

        {canUse(row, "verified_badge") && (
          <Panel title="Verified badge">
            {row.verified_at ? (
              <VerifiedBadge className="w-fit" />
            ) : (
              <p className="text-sm text-muted-foreground">
                {pendingVerificationCount > 0
                  ? "Your document is waiting for review."
                  : "Upload a certificate to show parents your qualification was checked."}
              </p>
            )}
            {!row.verified_at && (
              <Link
                href="/dashboard/verification"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-fit")}
              >
                <BadgeCheck aria-hidden />
                {pendingVerificationCount > 0 ? "See status" : "Get verified"}
              </Link>
            )}
          </Panel>
        )}
      </div>

      {isLive && canUse(row, "share_kit") && (
        <Panel title="Share kit">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- small SVG served by our own route */}
            <img
              src={tutorQrPath(row.slug)}
              alt={`QR code for ${profileUrl}`}
              width={128}
              height={128}
              className="size-32 rounded-lg border bg-white p-2"
            />
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-sm break-all">{profileUrl}</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={whatsappShareHref(`My classes are on ${site.name}: ${profileUrl}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ size: "sm" })}
                >
                  <MessageCircle aria-hidden />
                  Share on WhatsApp
                </a>
                <a
                  href={tutorSharePath(row.slug)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <QrCode aria-hidden />
                  Printable poster
                </a>
              </div>
            </div>
          </div>
        </Panel>
      )}

      <p className="text-sm text-muted-foreground">
        Want to leave?{" "}
        <Link href="/dashboard/delete" className="underline hover:text-foreground">
          Delete your account and profile
        </Link>
        .
      </p>
    </>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg bg-background/60 p-3">
      <span className="text-primary">{icon}</span>
      <span className="text-2xl font-bold">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

function AdminLink() {
  return (
    <Link href="/admin" className={cn(buttonVariants({ variant: "outline" }), "w-fit")}>
      <Shield aria-hidden />
      Admin area
    </Link>
  );
}
