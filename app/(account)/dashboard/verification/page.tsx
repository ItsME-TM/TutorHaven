import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { Field, FormMessage, NotConnected, Select, TextArea } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { VerifiedBadge } from "@/components/verified-badge";
import { requireSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getOwnTutor } from "@/lib/tutor-account";
import { VERIFICATION_DOC_KINDS, VERIFICATION_FILE_TYPES } from "@/lib/validation/public-forms";
import { requestVerification } from "../actions";

export const metadata: Metadata = { title: "Get the Verified badge" };

type RequestRow = {
  id: string;
  doc_kind: keyof typeof VERIFICATION_DOC_KINDS;
  status: "pending" | "approved" | "rejected";
  admin_note: string;
  created_at: string;
};

export default function VerificationPage({ searchParams }: PageProps<"/dashboard/verification">) {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Get the Verified badge" />
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <Verification searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Verification({
  searchParams,
}: Pick<PageProps<"/dashboard/verification">, "searchParams">) {
  if (!isSupabaseConfigured) return <NotConnected />;
  const params = await searchParams;
  const { supabase, user } = await requireSession("/dashboard/verification");
  const tutor = await getOwnTutor(supabase, user.id);
  if (!tutor) {
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">Create your profile first.</p>
      </Panel>
    );
  }

  const { data } = await supabase
    .from("verification_requests")
    .select("id, doc_kind, status, admin_note, created_at")
    .eq("tutor_id", tutor.row.id)
    .order("created_at", { ascending: false })
    .limit(5);
  const requests = (data ?? []) as RequestRow[];
  const pending = requests.find((request) => request.status === "pending");
  const lastRejected = requests[0]?.status === "rejected" ? requests[0] : null;

  if (tutor.row.verified_at) {
    return (
      <Panel>
        <div className="flex items-center gap-2">
          <VerifiedBadge />
          <span className="text-sm">
            Verified on {new Date(tutor.row.verified_at).toLocaleDateString("en-LK")}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Parents see the badge on your profile and in every list of tutors.
        </p>
      </Panel>
    );
  }

  return (
    <>
      {params.sent && (
        <FormMessage tone="success">
          Thanks. We will check your document within a few days.
        </FormMessage>
      )}
      <Panel title="Why get verified?">
        <p className="text-sm text-muted-foreground">
          The Verified badge tells parents that our team has seen proof of your qualification. Your
          document stays private: only you and our admins can open it, and it is never shown on your
          profile.
        </p>
      </Panel>
      {lastRejected && (
        <FormMessage>
          We could not verify your last document
          {lastRejected.admin_note ? `: ${lastRejected.admin_note}` : "."} You can upload another.
        </FormMessage>
      )}
      {pending ? (
        <Panel title="Waiting for review">
          <p className="text-sm text-muted-foreground">
            You sent a {VERIFICATION_DOC_KINDS[pending.doc_kind].toLowerCase()} on{" "}
            {new Date(pending.created_at).toLocaleDateString("en-LK")}. We will email you when it
            has been checked.
          </p>
        </Panel>
      ) : (
        <Panel title="Upload a document">
          <ActionForm action={requestVerification} submitLabel="Send for checking">
            <Field label="What is it?">
              <Select name="docKind" required defaultValue="">
                <option value="" disabled>
                  Choose one
                </option>
                {Object.entries(VERIFICATION_DOC_KINDS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="File"
              hint="PDF, JPG, PNG or WebP, up to 4 MB. A clear phone photo is fine."
            >
              <input
                type="file"
                name="document"
                required
                accept={Object.keys(VERIFICATION_FILE_TYPES).join(",")}
                className="text-sm file:mr-3 file:rounded-md file:border file:bg-muted file:px-3 file:py-1.5"
              />
            </Field>
            <Field label="Note for our team (optional)">
              <TextArea name="note" rows={3} maxLength={500} />
            </Field>
          </ActionForm>
        </Panel>
      )}
    </>
  );
}
