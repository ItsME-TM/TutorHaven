import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { LocationsEditor } from "@/components/dashboard/locations-editor";
import { WizardSteps } from "@/components/dashboard/wizard-steps";
import { Checkbox, Field, NotConnected, TextArea, TextInput } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { getDistricts, getTowns } from "@/lib/data";
import { CLASS_TYPES, MEDIUMS } from "@/lib/data/types";
import { CLASS_TYPE_LABELS, MEDIUM_LABELS } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getOwnTutor } from "@/lib/tutor-account";
import { saveClasses } from "../../actions";

export const metadata: Metadata = { title: "Your profile: classes" };

export default function ClassesPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Your profile" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ClassesForm />
      </Suspense>
    </div>
  );
}

async function ClassesForm() {
  if (!isSupabaseConfigured) return <NotConnected />;
  const { supabase, user } = await requireSession("/dashboard/profile/classes");
  const tutor = await getOwnTutor(supabase, user.id);
  if (!tutor) redirect("/dashboard/profile/basics");
  const [districts, towns] = await Promise.all([getDistricts(), getTowns()]);
  const row = tutor.row;

  return (
    <>
      <WizardSteps current="classes" hasProfile />
      <Panel title="3. Classes and locations">
        <ActionForm action={saveClasses} submitLabel="Save and continue">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">Teaching medium</legend>
            <div className="flex flex-wrap gap-4">
              {MEDIUMS.map((medium) => (
                <Checkbox
                  key={medium}
                  name="mediums"
                  value={medium}
                  defaultChecked={row.mediums.includes(medium)}
                  label={MEDIUM_LABELS[medium]}
                />
              ))}
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">Class types</legend>
            <div className="flex flex-wrap gap-4">
              {CLASS_TYPES.map((classType) => (
                <Checkbox
                  key={classType}
                  name="classTypes"
                  value={classType}
                  defaultChecked={row.class_types.includes(classType)}
                  label={CLASS_TYPE_LABELS[classType]}
                />
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Lowest monthly fee (LKR, optional)">
              <TextInput
                name="feeMinLkr"
                inputMode="numeric"
                defaultValue={row.fee_min_lkr ?? ""}
              />
            </Field>
            <Field label="Highest monthly fee (LKR, optional)">
              <TextInput
                name="feeMaxLkr"
                inputMode="numeric"
                defaultValue={row.fee_max_lkr ?? ""}
              />
            </Field>
          </div>
          <Field
            label="Weekly timetable (optional)"
            hint="e.g. “Sat 8–12 Grade 10, Sun 2–6 O/L revision”."
          >
            <TextArea name="timetable" rows={3} maxLength={1000} defaultValue={row.timetable} />
          </Field>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Where you teach</h3>
            <p className="text-xs text-muted-foreground">
              Your pin on the map sits at the town centre. Your home address is never shown.
            </p>
            <LocationsEditor
              districts={districts}
              towns={towns}
              initial={tutor.locations.map((location) => ({
                townId: location.town_id,
                venueName: location.venue_name ?? "",
                addressLine: location.address_line ?? "",
                isHomeVisit: location.is_home_visit,
                showExactLocation: location.show_exact_location,
                venueLat: location.venue_lat?.toString() ?? "",
                venueLng: location.venue_lng?.toString() ?? "",
              }))}
            />
          </div>
        </ActionForm>
      </Panel>
    </>
  );
}
