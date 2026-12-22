import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { SubjectsEditor } from "@/components/dashboard/subjects-editor";
import { TownOptions } from "@/components/dashboard/town-options";
import { Checkbox, Field, NotConnected, Select, TextInput } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { getDistricts, getLevels, getSubjects, getTowns } from "@/lib/data";
import { MEDIUMS } from "@/lib/data/types";
import { isBackendConfigured } from "@/lib/db/env";
import { MEDIUM_LABELS } from "@/lib/format";
import { getOwnTutor } from "@/lib/tutor-account";
import { createProfile } from "../actions";

export const metadata: Metadata = { title: "Create your profile" };

export default function SetupPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Create your free profile">
        <p className="text-muted-foreground">
          Just the basics for now. You can add fees, a timetable and more later.
        </p>
      </DashboardHeader>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SetupForm />
      </Suspense>
    </div>
  );
}

/** The only page a new tutor has to fill in. Everything else lives under /dashboard/profile. */
async function SetupForm() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db, user, profile } = await requireSession("/dashboard/setup");
  if (await getOwnTutor(db, user.id)) redirect("/dashboard");
  const [subjects, levels, districts, towns] = await Promise.all([
    getSubjects(),
    getLevels(),
    getDistricts(),
    getTowns(),
  ]);

  return (
    <Panel>
      <ActionForm action={createProfile} submitLabel="Create my profile" className="gap-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name as students know you">
            <TextInput
              name="displayName"
              required
              minLength={2}
              maxLength={80}
              defaultValue={profile.full_name}
              autoComplete="name"
            />
          </Field>
          <div className="flex flex-col gap-2">
            <Field label="Phone for parents to call">
              <TextInput
                name="phonePublic"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                placeholder="077 123 4567"
              />
            </Field>
            <Checkbox name="phoneIsWhatsapp" defaultChecked label="This number is on WhatsApp" />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">What you teach</h2>
          <SubjectsEditor subjects={subjects} levels={levels} initial={[]} />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Teaching medium</legend>
          <div className="flex flex-wrap gap-4">
            {MEDIUMS.map((medium) => (
              <Checkbox key={medium} name="mediums" value={medium} label={MEDIUM_LABELS[medium]} />
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <Field
            label="Town where you teach"
            hint="Parents see the town only, never your home address. You can add more towns later."
            className="max-w-md"
          >
            <Select name="townId" defaultValue="">
              <option value="">Choose a town</option>
              <TownOptions districts={districts} towns={towns} />
            </Select>
          </Field>
          <Checkbox name="online" label="I teach online" />
        </div>
      </ActionForm>
    </Panel>
  );
}
