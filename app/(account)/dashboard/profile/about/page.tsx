import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Fragment, Suspense } from "react";
import { ActionForm } from "@/components/dashboard/action-form";
import { BioField } from "@/components/dashboard/bio-field";
import { DashboardHeader, Panel } from "@/components/dashboard/dashboard-shell";
import { EditTabs } from "@/components/dashboard/edit-tabs";
import { PhotoUploader } from "@/components/dashboard/photo-uploader";
import { Field, NotConnected, TextArea, TextInput } from "@/components/forms/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth";
import { parseTutorFaqs } from "@/lib/data/db-source";
import type { TutorFaq } from "@/lib/data/types";
import { isBackendConfigured } from "@/lib/db/env";
import { tutorPath } from "@/lib/routes";
import { site } from "@/lib/site";
import { photoPublicUrl } from "@/lib/storage-env";
import { getOwnTutor } from "@/lib/tutor-account";
import { FAQ_ANSWER_MAX, FAQ_QUESTION_MAX, MAX_TUTOR_FAQS } from "@/lib/validation/tutor";
import { saveAbout, saveBio, saveFaqs } from "../../actions";

export const metadata: Metadata = { title: "Edit profile: about you" };

const EXAMPLE_QUESTIONS = [
  "Can my child join in the middle of the year?",
  "Do you give printed notes or past papers?",
  "Is there a free first class?",
];

export default function AboutPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader title="Edit profile" />
      <EditTabs current="about" />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AboutForms />
      </Suspense>
    </div>
  );
}

async function AboutForms() {
  if (!isBackendConfigured) return <NotConnected />;
  const { db, user } = await requireSession("/dashboard/profile/about");
  const tutor = await getOwnTutor(db, user.id);
  if (!tutor) redirect("/dashboard/setup");
  const row = tutor.row;
  const slugLocked = Boolean(row.published_at);
  const host = site.url.replace(/^https?:\/\//, "");
  const faqs = parseTutorFaqs(row.faqs);
  const rows = Array.from({ length: MAX_TUTOR_FAQS }, (_, index) => index);

  return (
    <>
      <Panel title="Photo">
        <PhotoUploader name={row.display_name} photoUrl={photoPublicUrl(row.photo_path)} />
      </Panel>
      <Panel id="bio" title="Bio">
        <ActionForm action={saveBio} submitLabel="Save bio">
          {/* The key swaps the three questions for the text box after the first save. */}
          <BioField key={row.bio === "" ? "empty" : "written"} defaultValue={row.bio} />
        </ActionForm>
      </Panel>
      <Panel title="Name and experience">
        <ActionForm action={saveAbout} submitLabel="Save details">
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
        </ActionForm>
      </Panel>
      <Panel id="questions" title="Questions parents ask (optional)">
        <p className="text-sm text-muted-foreground">
          Answer up to {MAX_TUTOR_FAQS} questions parents ask you most, in your own words. They
          appear on your profile and help it show up in Google. Leave a row empty to remove it.
          Examples: {EXAMPLE_QUESTIONS.join(" · ")}
        </p>
        <ActionForm action={saveFaqs} submitLabel="Save questions">
          {/* Saving closes gaps between rows, so the key redraws them with the saved values. */}
          <Fragment key={JSON.stringify(faqs)}>
            {/* Answered questions plus one empty row; the rest stay folded away. */}
            {rows.slice(0, faqs.length + 1).map((index) => (
              <FaqRow key={index} index={index} faq={faqs[index]} />
            ))}
            {rows.length > faqs.length + 1 && (
              <details className="flex flex-col">
                <summary className="cursor-pointer text-sm font-medium text-primary">
                  Add more questions
                </summary>
                <div className="flex flex-col gap-4 pt-3">
                  {rows.slice(faqs.length + 1).map((index) => (
                    <FaqRow key={index} index={index} />
                  ))}
                </div>
              </details>
            )}
          </Fragment>
        </ActionForm>
      </Panel>
    </>
  );
}

function FaqRow({ index, faq }: { index: number; faq?: TutorFaq }) {
  return (
    <fieldset className="flex flex-col gap-2 rounded-xl border p-3">
      <legend className="px-1 text-sm font-medium">Question {index + 1}</legend>
      <Field label="Question">
        <TextInput
          name={`question-${index}`}
          maxLength={FAQ_QUESTION_MAX}
          defaultValue={faq?.question ?? ""}
        />
      </Field>
      <Field label="Answer">
        <TextArea
          name={`answer-${index}`}
          rows={3}
          maxLength={FAQ_ANSWER_MAX}
          defaultValue={faq?.answer ?? ""}
        />
      </Field>
    </fieldset>
  );
}
