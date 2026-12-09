import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { Field, NotConnected, TextInput } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { deleteAccount } from "../actions";

export const metadata: Metadata = { title: "Delete your account" };

export default function DeletePage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Delete your account" />
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <DeleteForm />
      </Suspense>
    </div>
  );
}

async function DeleteForm() {
  if (!isSupabaseConfigured) return <NotConnected />;
  await requireSession("/dashboard/delete");
  return (
    <Panel>
      <p className="text-sm">
        This removes your public profile, photo, statistics and sign-in straight away. Pages that
        listed you update within a few minutes. It cannot be undone.
      </p>
      <ActionForm action={deleteAccount} submitLabel="Delete everything" variant="destructive">
        <Field label="Type DELETE to confirm">
          <TextInput name="confirm" required autoComplete="off" />
        </Field>
      </ActionForm>
    </Panel>
  );
}
