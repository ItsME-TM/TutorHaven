import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { EditTabs } from "@/components/dashboard/edit-tabs";
import { Field, NotConnected, TextInput } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { isBackendConfigured } from "@/lib/db/env";
import { getOwnTutor } from "@/lib/tutor-account";
import { saveContact } from "../../actions";

export const metadata: Metadata = { title: "Edit profile: contact and links" };

export default function ContactPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Edit profile" />
      <EditTabs current="contact" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ContactForm />
      </Suspense>
    </div>
  );
}

async function ContactForm() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db, user } = await requireSession("/dashboard/profile/contact");
  const tutor = await getOwnTutor(db, user.id);
  if (!tutor) redirect("/dashboard/setup");
  const row = tutor.row;

  return (
    <Panel title="Contact and links">
      <ActionForm action={saveContact} submitLabel="Save">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone for parents to call" hint="Shown on your profile.">
            <TextInput name="phonePublic" type="tel" required defaultValue={row.phone_public} />
          </Field>
          <Field label="WhatsApp number (optional)">
            <TextInput name="whatsapp" type="tel" defaultValue={row.whatsapp ?? ""} />
          </Field>
          <Field label="Facebook page (optional)">
            <TextInput name="facebookUrl" inputMode="url" defaultValue={row.facebook_url ?? ""} />
          </Field>
          <Field label="YouTube channel (optional)">
            <TextInput name="youtubeUrl" inputMode="url" defaultValue={row.youtube_url ?? ""} />
          </Field>
        </div>
      </ActionForm>
    </Panel>
  );
}
