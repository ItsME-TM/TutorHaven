import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Archive, Check, Inbox, Mail, MessageCircle, Phone, RotateCcw, Trash2 } from "lucide-react";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { formatPhone, telHref, whatsappHref } from "@/lib/format";
import { site } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getOwnTutor } from "@/lib/tutor-account";
import { cn } from "@/lib/utils";
import { ENQUIRY_STATUSES, type EnquiryStatus } from "@/lib/validation/public-forms";
import { deleteEnquiry, setEnquiryStatus } from "../actions";

export const metadata: Metadata = { title: "Messages from parents" };

type EnquiryRow = {
  id: string;
  parent_name: string;
  contact_phone: string;
  contact_email: string;
  student_level: string;
  message: string;
  status: EnquiryStatus;
  created_at: string;
};

const VIEWS: Record<EnquiryStatus, string> = {
  new: "New",
  replied: "Replied",
  archived: "Archived",
};

export default function EnquiriesPage({ searchParams }: PageProps<"/dashboard/enquiries">) {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Messages from parents">
        <p className="text-sm text-muted-foreground">
          Sent from the &quot;Send a message&quot; button on your profile.
        </p>
      </DashboardHeader>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <EnquiryInbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EnquiryInbox({
  searchParams,
}: Pick<PageProps<"/dashboard/enquiries">, "searchParams">) {
  if (!isSupabaseConfigured) return <NotConnected />;
  const params = await searchParams;
  const view: EnquiryStatus = ENQUIRY_STATUSES.includes(params.view as EnquiryStatus)
    ? (params.view as EnquiryStatus)
    : "new";
  const { supabase, user } = await requireSession("/dashboard/enquiries");
  const tutor = await getOwnTutor(supabase, user.id);
  if (!tutor) {
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">Create your profile first.</p>
      </Panel>
    );
  }

  const [{ data }, counts] = await Promise.all([
    supabase
      .from("enquiries")
      .select(
        "id, parent_name, contact_phone, contact_email, student_level, message, status, created_at",
      )
      .eq("tutor_id", tutor.row.id)
      .eq("status", view)
      .order("created_at", { ascending: false })
      .limit(100),
    Promise.all(
      ENQUIRY_STATUSES.map((status) =>
        supabase
          .from("enquiries")
          .select("id", { count: "exact", head: true })
          .eq("tutor_id", tutor.row.id)
          .eq("status", status),
      ),
    ),
  ]);
  const rows = (data ?? []) as EnquiryRow[];

  return (
    <>
      <nav
        aria-label="Message folders"
        className="flex gap-1 overflow-x-auto border-b pb-px text-sm"
      >
        {ENQUIRY_STATUSES.map((status, index) => (
          <Link
            key={status}
            href={`/dashboard/enquiries?view=${status}`}
            aria-current={view === status ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-t-md px-3 py-2 hover:bg-muted",
              view === status && "border-b-2 border-primary font-medium",
            )}
          >
            {VIEWS[status]} ({counts[index].count ?? 0})
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Panel>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Inbox className="size-4" aria-hidden />
            {view === "new"
              ? "No new messages. Share your profile link to get more."
              : `No ${VIEWS[view].toLowerCase()} messages.`}
          </p>
        </Panel>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.id}>
              <EnquiryCard row={row} tutorName={tutor.row.display_name} view={view} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function EnquiryCard({
  row,
  tutorName,
  view,
}: {
  row: EnquiryRow;
  tutorName: string;
  view: EnquiryStatus;
}) {
  const reply = `Hi ${row.parent_name}, this is ${tutorName}. Thank you for your message on ${site.name}.`;
  return (
    <Panel className="gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{row.parent_name}</h2>
        <span className="text-xs text-muted-foreground">
          {new Date(row.created_at).toLocaleString("en-LK", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </span>
      </div>
      {row.student_level && (
        <p className="text-xs text-muted-foreground">Grade / exam: {row.student_level}</p>
      )}
      <p className="text-sm leading-relaxed whitespace-pre-line">{row.message}</p>
      <div className="flex flex-wrap gap-2 pt-1">
        {row.contact_phone && (
          <>
            <a
              href={whatsappHref(row.contact_phone, reply)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "sm" })}
            >
              <MessageCircle aria-hidden />
              WhatsApp
            </a>
            <a
              href={telHref(row.contact_phone)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Phone aria-hidden />
              {formatPhone(row.contact_phone)}
            </a>
          </>
        )}
        {row.contact_email && (
          <a
            href={`mailto:${row.contact_email}?subject=${encodeURIComponent(`Your message on ${site.name}`)}&body=${encodeURIComponent(reply)}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Mail aria-hidden />
            Email
          </a>
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t pt-2">
        {view !== "replied" && (
          <StatusButton id={row.id} status="replied" view={view} icon={<Check aria-hidden />}>
            Mark replied
          </StatusButton>
        )}
        {view !== "archived" && (
          <StatusButton id={row.id} status="archived" view={view} icon={<Archive aria-hidden />}>
            Archive
          </StatusButton>
        )}
        {view !== "new" && (
          <StatusButton id={row.id} status="new" view={view} icon={<RotateCcw aria-hidden />}>
            Move to new
          </StatusButton>
        )}
        {view === "archived" && (
          <form action={deleteEnquiry}>
            <input type="hidden" name="id" value={row.id} />
            <Button type="submit" variant="ghost" size="sm" className="text-destructive">
              <Trash2 aria-hidden />
              Delete
            </Button>
          </form>
        )}
      </div>
    </Panel>
  );
}

function StatusButton({
  id,
  status,
  view,
  icon,
  children,
}: {
  id: string;
  status: EnquiryStatus;
  view: EnquiryStatus;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <form action={setEnquiryStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="view" value={view} />
      <Button type="submit" variant="ghost" size="sm">
        {icon}
        {children}
      </Button>
    </form>
  );
}
