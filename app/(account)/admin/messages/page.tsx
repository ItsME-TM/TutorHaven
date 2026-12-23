import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Check, Inbox, MessageCircle, RotateCcw } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { NotConnected } from "@/components/forms/fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { isBackendConfigured } from "@/lib/db/env";
import { forwardText, tutorCanReadInbox, tutorForwardNumber } from "@/lib/enquiry-forward";
import { formatPhone, whatsappHref } from "@/lib/format";
import { tutorPath } from "@/lib/routes";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { setEnquiryForwarded } from "../actions";

export const metadata: Metadata = { title: "Admin: messages" };

type View = "waiting" | "all";

const VIEWS: { view: View; label: string }[] = [
  { view: "waiting", label: "To forward" },
  { view: "all", label: "All recent" },
];

type MessageRow = {
  id: string;
  parent_name: string;
  contact_phone: string;
  contact_email: string;
  student_level: string;
  message: string;
  status: "new" | "replied" | "archived";
  created_at: string;
  tutor_id: string;
  tutor_slug: string;
  tutor_name: string;
  tutor_whatsapp: string | null;
  tutor_phone: string;
  tutor_email: string | null;
};

const INTRO =
  "Tutors you added yourself have no account email, so they can't sign in to read messages. Forward those on WhatsApp, then mark them forwarded.";

// Tutors with no account email can't sign in, so they never see their inbox.
const NO_INBOX = "coalesce(p.email, '') = ''";

export default function AdminMessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/messages" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Messages searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Messages({ searchParams }: Pick<PageProps<"/admin/messages">, "searchParams">) {
  if (!isBackendConfigured) return <NotConnected />;
  const params = await searchParams;
  const view: View = params.view === "all" ? "all" : "waiting";
  const { db } = await requireAdmin();

  const rows = await db.many<MessageRow>(
    `select e.id, e.parent_name, e.contact_phone, e.contact_email, e.student_level, e.message,
       e.status, e.created_at, t.id as tutor_id, t.slug as tutor_slug,
       t.display_name as tutor_name, t.whatsapp as tutor_whatsapp,
       t.phone_public as tutor_phone, p.email as tutor_email
     from public.enquiries e
     join public.tutors t on t.id = e.tutor_id
     left join public.profiles p on p.id = t.user_id
     ${view === "waiting" ? `where e.status = 'new' and ${NO_INBOX}` : ""}
     order by e.created_at desc
     limit 100`,
  );

  return (
    <>
      <p className="text-sm text-muted-foreground">{INTRO}</p>
      <nav
        aria-label="Message folders"
        className="flex gap-1 overflow-x-auto border-b pb-px text-sm"
      >
        {VIEWS.map((item) => (
          <Link
            key={item.view}
            href={`/admin/messages?view=${item.view}`}
            aria-current={view === item.view ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-t-md px-3 py-2 hover:bg-muted",
              view === item.view && "border-b-2 border-primary font-medium",
            )}
          >
            {item.label}
            {item.view === view && ` (${rows.length})`}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Panel>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Inbox className="size-4" aria-hidden />
            {view === "waiting" ? "Nothing to forward." : "No messages yet."}
          </p>
        </Panel>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.id}>
              <MessageCard row={row} view={view} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function MessageCard({ row, view }: { row: MessageRow; view: View }) {
  const canRead = tutorCanReadInbox(row.tutor_email);
  const number = tutorForwardNumber(row.tutor_whatsapp, row.tutor_phone);
  const text = forwardText(row.tutor_name, site.name, {
    parentName: row.parent_name,
    contactPhone: row.contact_phone,
    contactEmail: row.contact_email,
    studentLevel: row.student_level,
    message: row.message,
  });
  const forwarded = row.status !== "new";
  const phone = row.contact_phone ? formatPhone(row.contact_phone) : "";
  const contact = [phone, row.contact_email].filter(Boolean).join(" / ");
  return (
    <Panel className="gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">
          {row.parent_name}
          <span className="font-normal text-muted-foreground"> to </span>
          <Link href={tutorPath(row.tutor_slug)} className="hover:underline">
            {row.tutor_name}
          </Link>
        </h2>
        <span className="text-xs text-muted-foreground">
          {new Date(row.created_at).toLocaleString("en-LK", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        {canRead
          ? "The tutor sees this in their own inbox."
          : forwarded
            ? "Forwarded to the tutor."
            : "The tutor can't see this until you forward it."}
      </p>
      {row.student_level && (
        <p className="text-xs text-muted-foreground">Grade / exam: {row.student_level}</p>
      )}
      <p className="text-sm leading-relaxed whitespace-pre-line">{row.message}</p>
      <p className="text-xs text-muted-foreground">Reply to: {contact}</p>
      {!canRead && (
        <div className="flex flex-wrap gap-2 border-t pt-2">
          {number ? (
            <a
              href={whatsappHref(number, text)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "sm" })}
            >
              <MessageCircle aria-hidden />
              Forward on WhatsApp
            </a>
          ) : (
            <p className="text-sm text-destructive">
              This profile has no WhatsApp or phone number to forward to.
            </p>
          )}
          <form action={setEnquiryForwarded}>
            <input type="hidden" name="id" value={row.id} />
            <input type="hidden" name="forwarded" value={forwarded ? "0" : "1"} />
            <input type="hidden" name="back" value={`/admin/messages?view=${view}`} />
            <Button type="submit" variant="outline" size="sm">
              {forwarded ? <RotateCcw aria-hidden /> : <Check aria-hidden />}
              {forwarded ? "Move back to forward" : "Mark forwarded"}
            </Button>
          </form>
        </div>
      )}
    </Panel>
  );
}
