"use server";

import { redirect } from "next/navigation";
import { tutorPath, tutorReviewPath } from "@/lib/routes";
import { checkPublicForm } from "@/lib/spam";
import { adminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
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
  if (!isAdminClientConfigured) {
    redirect(thanks);
  }

  const db = adminClient();
  const check = await checkPublicForm(db, "reviews", form);
  if (!check.ok) {
    redirect(`${formPath}?invalid=${check.reason}`);
  }

  const { data: tutor } = await db
    .from("tutors")
    .select("id")
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle<{ id: string }>();
  if (!tutor) {
    redirect(tutorPath(slug));
  }

  const input = parsed.data;
  const { error } = await db.from("reviews").insert({
    tutor_id: tutor.id,
    reviewer_name: input.reviewerName,
    reviewer_relation: input.reviewerRelation,
    rating: input.rating,
    body: input.body,
    reviewer_contact: input.reviewerContact,
    ip_hash: check.ipHash,
  });
  if (error) {
    console.error("submitReview", error.message);
    redirect(`${formPath}?invalid=save`);
  }
  redirect(thanks);
}
