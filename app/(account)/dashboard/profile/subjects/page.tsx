import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { EditTabs } from "@/components/dashboard/edit-tabs";
import { SubjectsEditor } from "@/components/dashboard/subjects-editor";
import { NotConnected } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { getLevels, getSubjects } from "@/lib/data";
import { isBackendConfigured } from "@/lib/db/env";
import { getOwnTutor } from "@/lib/tutor-account";
import { saveSubjects } from "../../actions";

export const metadata: Metadata = { title: "Edit profile: subjects" };

export default function SubjectsPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Edit profile" />
      <EditTabs current="subjects" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SubjectsForm />
      </Suspense>
    </div>
  );
}

async function SubjectsForm() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db, user } = await requireSession("/dashboard/profile/subjects");
  const tutor = await getOwnTutor(db, user.id);
  if (!tutor) redirect("/dashboard/setup");
  const [subjects, levels] = await Promise.all([getSubjects(), getLevels()]);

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
        <ActionForm action={saveSubjects} submitLabel="Save">
          <SubjectsEditor
            subjects={[...subjects].sort((a, b) => a.nameEn.localeCompare(b.nameEn))}
            levels={levels}
            initial={initial}
          />
        </ActionForm>
      </Panel>
    </>
  );
}
