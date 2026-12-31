import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { EditTabs } from "@/components/dashboard/edit-tabs";
import { LocationsEditor } from "@/components/dashboard/locations-editor";
import { SubjectsEditor } from "@/components/dashboard/subjects-editor";
import { Checkbox, Field, NotConnected, TextArea, TextInput } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { getDistricts, getLevels, getSubjects, getTowns } from "@/lib/data";
import { CLASS_TYPES, MEDIUMS } from "@/lib/data/types";
import { CLASS_TYPE_LABELS, MEDIUM_LABELS } from "@/lib/format";
import { isBackendConfigured } from "@/lib/db/env";
import { getOwnTutor } from "@/lib/tutor-account";
import { saveClasses, saveSubjects } from "../../actions";

export const metadata: Metadata = { title: "Edit profile: classes" };

export default function ClassesPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Edit profile" />
      <EditTabs current="classes" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ClassesForm />
      </Suspense>
    </div>
  );
}

async function ClassesForm() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db, user } = await requireSession("/dashboard/profile/classes");
  const tutor = await getOwnTutor(db, user.id);
  if (!tutor) redirect("/dashboard/setup");
  const [districts, towns, subjects, levels] = await Promise.all([
    getDistricts(),
    getTowns(),
    getSubjects(),
    getLevels(),
  ]);
  const row = tutor.row;

  const bySubject = new Map<number, number[]>();
  for (const item of tutor.subjects) {
    bySubject.set(item.subject_id, [...(bySubject.get(item.subject_id) ?? []), item.level_id]);
  }
  const initial = Array.from(bySubject, ([subjectId, levelIds]) => ({ subjectId, levelIds }));

  return (
    <>
      <Panel title="Subjects and grades">
        <p className="text-sm text-muted-foreground">
          Pick each subject you teach and tick the grades or exams. Each one gets you onto its own
          Google landing page, like “Maths tuition in Kandy”.
        </p>
        <ActionForm action={saveSubjects} submitLabel="Save subjects">
          <SubjectsEditor
            subjects={[...subjects].sort((a, b) => a.nameEn.localeCompare(b.nameEn))}
            levels={levels}
            initial={initial}
          />
        </ActionForm>
      </Panel>
      <Panel title="Classes, fees and towns">
        <ActionForm action={saveClasses} submitLabel="Save classes">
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
