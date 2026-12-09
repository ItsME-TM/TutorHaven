import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FileText } from "lucide-react";
import { decideVerification } from "@/app/(account)/admin/actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { Panel } from "@/components/dashboard/dashboard-shell";
import { Field, FormMessage, NotConnected, TextInput } from "@/components/forms/fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured, VERIFICATION_BUCKET } from "@/lib/supabase/env";
import { VERIFICATION_DOC_KINDS } from "@/lib/validation/public-forms";

export const metadata: Metadata = { title: "Admin: verification" };

/** Signed document links stay valid this long (seconds). */
const SIGNED_URL_SECONDS = 600;

type RequestRow = {
  id: string;
  tutor_id: string;
  doc_path: string;
  doc_kind: keyof typeof VERIFICATION_DOC_KINDS;
  note: string;
  created_at: string;
  tutors: { display_name: string; qualifications: string; status: string } | null;
};

export default function AdminVerificationPage({ searchParams }: PageProps<"/admin/verification">) {
  return (
    <div className="flex flex-col gap-5">
      <AdminNav current="/admin/verification" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Requests searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Requests({ searchParams }: Pick<PageProps<"/admin/verification">, "searchParams">) {
  if (!isSupabaseConfigured) return <NotConnected />;
  const { supabase } = await requireAdmin();
  const { error } = await searchParams;
  const { data } = await supabase
    .from("verification_requests")
    .select(
      "id, tutor_id, doc_path, doc_kind, note, created_at, tutors(display_name, qualifications, status)",
    )
    .eq("status", "pending")
    .order("created_at")
    .limit(50);
  const rows = (data ?? []) as unknown as RequestRow[];

  const signed =
    rows.length === 0
      ? []
      : ((
          await supabase.storage.from(VERIFICATION_BUCKET).createSignedUrls(
            rows.map((row) => row.doc_path),
            SIGNED_URL_SECONDS,
          )
        ).data ?? []);
  const urlByPath = new Map(signed.map((item) => [item.path, item.signedUrl]));

  return (
    <>
      {error === "note" && (
        <FormMessage>Write a note for the tutor to reject a document.</FormMessage>
      )}
      {error === "save" && <FormMessage>Could not save. Try again.</FormMessage>}
      <p className="text-sm text-muted-foreground">
        Check that the name on the document matches the profile and that it supports the
        qualifications the tutor lists. Document links expire after 10 minutes; reload to get new
        ones.
      </p>
      {rows.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">No documents waiting.</p>
        </Panel>
      ) : (
        rows.map((row) => {
          const url = urlByPath.get(row.doc_path);
          return (
            <Panel key={row.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  href={`/admin/tutors/${row.tutor_id}`}
                  className="font-semibold hover:underline"
                >
                  {row.tutors?.display_name ?? "Deleted tutor"}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {new Date(row.created_at).toLocaleString("en-LK")}
                </span>
              </div>
              <p className="text-sm">{VERIFICATION_DOC_KINDS[row.doc_kind]}</p>
              {row.tutors?.qualifications && (
                <p className="text-sm text-muted-foreground">
                  Profile says: {row.tutors.qualifications}
                </p>
              )}
              {row.note && <p className="text-sm">Note from tutor: {row.note}</p>}
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm", className: "w-fit" })}
                >
                  <FileText aria-hidden />
                  Open document
                </a>
              ) : (
                <p className="text-sm text-destructive">Could not create a link to the document.</p>
              )}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <form action={decideVerification}>
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <input type="hidden" name="back" value="/admin/verification" />
                  <Button type="submit" size="sm">
                    Approve and add badge
                  </Button>
                </form>
                <form
                  action={decideVerification}
                  className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end"
                >
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <input type="hidden" name="back" value="/admin/verification" />
                  <Field label="Or reject with a note" className="flex-1">
                    <TextInput
                      name="note"
                      maxLength={500}
                      placeholder="e.g. The name does not match"
                    />
                  </Field>
                  <Button type="submit" size="sm" variant="outline">
                    Reject
                  </Button>
                </form>
              </div>
            </Panel>
          );
        })
      )}
    </>
  );
}
