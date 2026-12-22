import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { EditTabs } from "@/components/dashboard/edit-tabs";
import { Field, NotConnected, TextArea, TextInput } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { tutorPath } from "@/lib/routes";
import { site } from "@/lib/site";
import { isBackendConfigured } from "@/lib/db/env";
import { getOwnTutor } from "@/lib/tutor-account";
import { saveBasics } from "../../actions";

export const metadata: Metadata = { title: "Edit profile: basics" };

export default function BasicsPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Edit profile" />
      <EditTabs current="basics" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <BasicsForm />
      </Suspense>
    </div>
  );
}

async function BasicsForm() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db, user } = await requireSession("/dashboard/profile/basics");
  const tutor = await getOwnTutor(db, user.id);
  if (!tutor) redirect("/dashboard/setup");
  const row = tutor.row;
  const slugLocked = Boolean(row.published_at);
  const host = site.url.replace(/^https?:\/\//, "");

  return (
    <>
      <Panel title="Basics">
        <ActionForm action={saveBasics} submitLabel="Save">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name as students know you">
              <TextInput
                name="displayName"
                required
                maxLength={80}
                defaultValue={row.display_name}
                autoComplete="name"
              />
            </Field>
            <Field label="Years of teaching experience">
              <TextInput
                name="yearsExperience"
                inputMode="numeric"
                defaultValue={row.years_experience ?? ""}
              />
            </Field>
          </div>
          <Field
            label="Headline"
            hint="One line parents see first, e.g. “A/L Combined Maths classes in Sinhala medium”."
          >
            <TextInput name="headline" required maxLength={120} defaultValue={row.headline} />
          </Field>
          <Field
            label="Profile link"
            hint={
              slugLocked
                ? "Your link is fixed now that your profile is live."
                : `Lowercase letters, numbers and hyphens. Your page: ${host}${tutorPath("your-link")}`
            }
          >
            <div className="flex items-center gap-1 text-sm">
              <span className="shrink-0 text-muted-foreground">/tutor/</span>
              <TextInput
                name="slug"
                required
                readOnly={slugLocked}
                maxLength={60}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                defaultValue={row.slug}
              />
            </div>
          </Field>
          <Field
            label="Qualifications"
            hint="Degrees, teaching diplomas, years at a school, results."
          >
            <TextArea
              name="qualifications"
              rows={3}
              maxLength={1000}
              defaultValue={row.qualifications}
            />
          </Field>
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
    </>
  );
}
