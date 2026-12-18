"use server";

import { redirect } from "next/navigation";
import { tutorPath, tutorReviewPath } from "@/lib/routes";
import { checkPublicForm } from "@/lib/spam";
import { serviceDb } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/db/env";
import { invalidFields, reviewSchema } from "@/lib/validation/public-forms";
import { formString } from "@/lib/validation/tutor";

/**
 * Saves a review as 'pending'. It only appears on the profile after an admin
 * approves it in /admin/reviews, so self-written or fake reviews can be caught.
 */
export async function submitReview(form: FormData) {
  const slug = formString(form, "slug");
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) {
    redirect("/");
  }
  const formPath = tutorReviewPath(slug);
  const thanks = `${formPath}/thanks`;
  if (formString(form, "website") !== "") {
    redirect(thanks);
  }

  const parsed = reviewSchema.safeParse({
    reviewerName: formString(form, "reviewerName"),
    reviewerRelation: formString(form, "reviewerRelation"),
    rating: formString(form, "rating"),
    body: formString(form, "body"),
    reviewerContact: formString(form, "reviewerContact"),
    confirm: form.get("confirm") === "on",
  });
  if (!parsed.success) {
    redirect(`${formPath}?invalid=${invalidFields(parsed.error.issues)}`);
  }
  if (!isDatabaseConfigured) {
    redirect(thanks);
  }

  const db = serviceDb();
  const check = await checkPublicForm(db, "reviews", form);
  if (!check.ok) {
    redirect(`${formPath}?invalid=${check.reason}`);
  }

  const tutor = await db.one<{ id: string }>(
    "select id from public.tutors where slug = $1 and status = 'live'",
    [slug],
  );
  if (!tutor) {
    redirect(tutorPath(slug));
  }

  const input = parsed.data;
  let saved = true;
  try {
    await db.exec(
      `insert into public.reviews
         (tutor_id, reviewer_name, reviewer_relation, rating, body, reviewer_contact, ip_hash)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        tutor.id,
        input.reviewerName,
        input.reviewerRelation,
        input.rating,
        input.body,
        input.reviewerContact,
        check.ipHash,
      ],
    );
  } catch (error) {
    console.error("submitReview", error);
    saved = false;
  }
  if (!saved) {
    redirect(`${formPath}?invalid=save`);
  }
  redirect(thanks);
}
