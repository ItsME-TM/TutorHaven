import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { EditTabs } from "@/components/dashboard/edit-tabs";
import { Field, NotConnected, TextArea, TextInput } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { parseTutorFaqs } from "@/lib/data/db-source";
import { isBackendConfigured } from "@/lib/db/env";
import { getOwnTutor } from "@/lib/tutor-account";
import { FAQ_ANSWER_MAX, FAQ_QUESTION_MAX, MAX_TUTOR_FAQS } from "@/lib/validation/tutor";
import { saveFaqs } from "../../actions";

export const metadata: Metadata = { title: "Edit profile: questions parents ask" };

const EXAMPLE_QUESTIONS = [
  "Can my child join in the middle of the year?",
  "Do you give printed notes or past papers?",
  "Is there a free first class?",
];

export default function FaqsPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Edit profile" />
      <EditTabs current="faqs" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <FaqsForm />
      </Suspense>
    </div>
  );
}

async function FaqsForm() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db, user } = await requireSession("/dashboard/profile/faqs");
  const tutor = await getOwnTutor(db, user.id);
  if (!tutor) redirect("/dashboard/setup");
  const faqs = parseTutorFaqs(tutor.row.faqs);

  return (
    <Panel title={`Up to ${MAX_TUTOR_FAQS} questions`}>
      <p className="text-sm text-muted-foreground">
        Answer the questions parents ask you most, in your own words. They appear on your profile
        and help it show up in Google. Leave a row empty to remove it. Examples:{" "}
        {EXAMPLE_QUESTIONS.join(" · ")}
      </p>
      <ActionForm action={saveFaqs} submitLabel="Save">
        {Array.from({ length: MAX_TUTOR_FAQS }, (_, index) => (
          <fieldset key={index} className="flex flex-col gap-2 rounded-xl border p-3">
            <legend className="px-1 text-sm font-medium">Question {index + 1}</legend>
            <Field label="Question">
              <TextInput
                name={`question-${index}`}
                maxLength={FAQ_QUESTION_MAX}
                defaultValue={faqs[index]?.question ?? ""}
              />
            </Field>
            <Field label="Answer">
              <TextArea
                name={`answer-${index}`}
                rows={3}
                maxLength={FAQ_ANSWER_MAX}
                defaultValue={faqs[index]?.answer ?? ""}
              />
            </Field>
          </fieldset>
        ))}
      </ActionForm>
    </Panel>
  );
}
