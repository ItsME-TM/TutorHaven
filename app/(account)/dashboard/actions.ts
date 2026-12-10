"use server";

import { redirect } from "next/navigation";
import { getSession, type Profile } from "@/lib/auth";
import { CLASS_TYPES, MEDIUMS, type ClassType, type Medium } from "@/lib/data/types";
import { adminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { PHOTO_BUCKET, VERIFICATION_BUCKET } from "@/lib/supabase/env";
import { z } from "zod";
import {
  ENQUIRY_STATUSES,
  VERIFICATION_FILE_TYPES,
  verificationSchema,
} from "@/lib/validation/public-forms";
import { getOwnTutor, refreshPublicPages, tutorProgress } from "@/lib/tutor-account";
import {
  basicsSchema,
  bioSchema,
  classesSchema,
  faqsSchema,
  formString,
  formStrings,
  issueMessages,
  MAX_TUTOR_FAQS,
  photoPathSchema,
  subjectsSchema,
} from "@/lib/validation/tutor";

export type ActionState = { errors?: string[]; message?: string };

async function sessionOrRedirect() {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=/dashboard");
  }
  return session;
}

async function ownTutorOrRedirect() {
  const session = await sessionOrRedirect();
  const tutor = await getOwnTutor(session.supabase, session.user.id);
  if (!tutor) {
    redirect("/dashboard/profile/basics");
  }
  return { ...session, tutor };
}

function afterSave(slug: string, status: string) {
  if (status === "live") {
    refreshPublicPages(slug);
  }
}

// ---------- Step 1: basics (creates the profile the first time) ----------

export async function saveBasics(_state: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, user, profile } = await sessionOrRedirect();
  const parsed = basicsSchema.safeParse({
    displayName: formString(form, "displayName"),
    headline: formString(form, "headline"),
    slug: formString(form, "slug"),
    yearsExperience: formString(form, "yearsExperience"),
    qualifications: formString(form, "qualifications"),
    phonePublic: formString(form, "phonePublic"),
    whatsapp: formString(form, "whatsapp"),
    facebookUrl: formString(form, "facebookUrl"),
    youtubeUrl: formString(form, "youtubeUrl"),
  });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const input = parsed.data;
  const values = {
    display_name: input.displayName,
    headline: input.headline,
    years_experience: input.yearsExperience,
    qualifications: input.qualifications,
    phone_public: input.phonePublic,
    whatsapp: input.whatsapp,
    facebook_url: input.facebookUrl,
    youtube_url: input.youtubeUrl,
  };

  const existing = await getOwnTutor(supabase, user.id);
  let result;
  if (existing) {
    // The URL is fixed once published (also enforced by a database trigger).
    const slug = existing.row.published_at ? existing.row.slug : input.slug;
    result = await supabase
      .from("tutors")
      .update({ ...values, slug })
      .eq("id", existing.row.id);
    if (!result.error) afterSave(existing.row.slug, existing.row.status);
  } else {
    result = await supabase
      .from("tutors")
      .insert({ ...values, slug: input.slug, user_id: user.id });
    if (!result.error && !(profile as Profile).full_name) {
      await supabase.from("profiles").update({ full_name: input.displayName }).eq("id", user.id);
    }
  }

  if (result.error) {
    if (result.error.code === "23505") {
      return { errors: ["That profile link is already taken. Try adding your town or subject."] };
    }
    console.error("saveBasics", result.error.message);
    return { errors: ["Could not save. Please try again."] };
  }
  redirect("/dashboard/profile/subjects");
}

// ---------- Step 2: subjects and grades ----------

export async function saveSubjects(_state: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, tutor } = await ownTutorOrRedirect();
  const pairs = new Map<string, { subjectId: number; levelId: number }>();
  for (const rowKey of formStrings(form, "row")) {
    const subjectId = Number(formString(form, `subject-${rowKey}`));
    if (!subjectId) continue;
    for (const level of formStrings(form, `levels-${rowKey}`)) {
      const levelId = Number(level);
      if (levelId) pairs.set(`${subjectId}:${levelId}`, { subjectId, levelId });
    }
  }
  const parsed = subjectsSchema.safeParse({ pairs: Array.from(pairs.values()) });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }

  const removed = await supabase.from("tutor_subjects").delete().eq("tutor_id", tutor.row.id);
  const inserted =
    removed.error ??
    (
      await supabase.from("tutor_subjects").insert(
        parsed.data.pairs.map((pair) => ({
          tutor_id: tutor.row.id,
          subject_id: pair.subjectId,
          level_id: pair.levelId,
        })),
      )
    ).error;
  if (inserted) {
    console.error("saveSubjects", inserted.message);
    return { errors: ["Could not save your subjects. Please try again."] };
  }
  afterSave(tutor.row.slug, tutor.row.status);
  redirect("/dashboard/profile/classes");
}

// ---------- Step 3: classes, mediums, fees and locations ----------

function parseNumberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : Number.NaN;
}

export async function saveClasses(_state: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, tutor } = await ownTutorOrRedirect();
  const locations = formStrings(form, "loc").flatMap((key) => {
    const townId = Number(formString(form, `town-${key}`));
    if (!townId) return [];
    return [
      {
        townId,
        venueName: formString(form, `venue-${key}`),
        addressLine: formString(form, `address-${key}`),
        isHomeVisit: form.get(`homeVisit-${key}`) === "on",
        showExactLocation: form.get(`exact-${key}`) === "on",
        venueLat: parseNumberOrNull(formString(form, `lat-${key}`)),
        venueLng: parseNumberOrNull(formString(form, `lng-${key}`)),
      },
    ];
  });

  const parsed = classesSchema.safeParse({
    mediums: formStrings(form, "mediums").filter((value) => MEDIUMS.includes(value as Medium)),
    classTypes: formStrings(form, "classTypes").filter((value) =>
      CLASS_TYPES.includes(value as ClassType),
    ),
    feeMinLkr: formString(form, "feeMinLkr"),
    feeMaxLkr: formString(form, "feeMaxLkr"),
    timetable: formString(form, "timetable"),
    locations,
  });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const input = parsed.data;

  const updated = await supabase
    .from("tutors")
    .update({
      mediums: input.mediums,
      class_types: input.classTypes,
      fee_min_lkr: input.feeMinLkr,
      fee_max_lkr: input.feeMaxLkr,
      timetable: input.timetable,
    })
    .eq("id", tutor.row.id);
  const removed =
    updated.error ??
    (await supabase.from("tutor_locations").delete().eq("tutor_id", tutor.row.id)).error;
  const inserted =
    removed ??
    (input.locations.length === 0
      ? null
      : (
          await supabase.from("tutor_locations").insert(
            input.locations.map((location, index) => ({
              tutor_id: tutor.row.id,
              town_id: location.townId,
              venue_name: location.venueName,
              address_line: location.addressLine,
              is_home_visit: location.isHomeVisit,
              show_exact_location: location.showExactLocation,
              venue_lat: location.venueLat,
              venue_lng: location.venueLng,
              sort: index,
            })),
          )
        ).error);
  if (inserted) {
    console.error("saveClasses", inserted.message);
    return { errors: ["Could not save your classes. Please try again."] };
  }
  afterSave(tutor.row.slug, tutor.row.status);
  redirect("/dashboard/profile/photo");
}

// ---------- Step 4: bio and photo ----------

export async function saveBio(_state: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, tutor } = await ownTutorOrRedirect();
  const parsed = bioSchema.safeParse({ bio: formString(form, "bio") });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const { error } = await supabase
    .from("tutors")
    .update({ bio: parsed.data.bio })
    .eq("id", tutor.row.id);
  if (error) {
    console.error("saveBio", error.message);
    return { errors: ["Could not save your bio. Please try again."] };
  }
  afterSave(tutor.row.slug, tutor.row.status);
  redirect("/dashboard?saved=1");
}

/** Called by the photo uploader after the file is in storage. */
export async function setPhoto(photoPath: string): Promise<ActionState> {
  const { supabase, tutor } = await ownTutorOrRedirect();
  const parsed = photoPathSchema.safeParse(photoPath);
  if (!parsed.success || !photoPath.startsWith(`tutors/${tutor.row.id}/`)) {
    return { errors: ["Unexpected photo path."] };
  }
  const previous = tutor.row.photo_path;
  const { error } = await supabase
    .from("tutors")
    .update({ photo_path: photoPath })
    .eq("id", tutor.row.id);
  if (error) {
    return { errors: ["Could not save your photo. Please try again."] };
  }
  if (previous && previous !== photoPath) {
    await supabase.storage.from(PHOTO_BUCKET).remove([previous]);
  }
  afterSave(tutor.row.slug, tutor.row.status);
  return { message: "Photo saved." };
}

// ---------- Optional: tutor-written FAQ ----------

export async function saveFaqs(_state: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, tutor } = await ownTutorOrRedirect();
  const parsed = faqsSchema.safeParse({
    faqs: Array.from({ length: MAX_TUTOR_FAQS }, (_, index) => ({
      question: formString(form, `question-${index}`),
      answer: formString(form, `answer-${index}`),
    })),
  });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const { error } = await supabase
    .from("tutors")
    .update({ faqs: parsed.data.faqs })
    .eq("id", tutor.row.id);
  if (error) {
    console.error("saveFaqs", error.message);
    return { errors: ["Could not save your questions. Please try again."] };
  }
  afterSave(tutor.row.slug, tutor.row.status);
  return { message: "Questions saved." };
}

// ---------- Review and account ----------

export async function submitForReview(_state: ActionState, _form: FormData): Promise<ActionState> {
  const { supabase, tutor } = await ownTutorOrRedirect();
  const { missing } = tutorProgress(tutor);
  if (missing.length > 0) {
    return { errors: [`Before sending for review, add ${missing.join(", ")}.`] };
  }
  if (!["draft", "rejected"].includes(tutor.row.status)) {
    return { errors: ["Your profile is already in review or live."] };
  }
  const { error } = await supabase
    .from("tutors")
    .update({ status: "pending" })
    .eq("id", tutor.row.id);
  if (error) {
    console.error("submitForReview", error.message);
    return { errors: ["Could not send for review. Please try again."] };
  }
  redirect("/dashboard?submitted=1");
}

export async function withdrawFromReview(): Promise<void> {
  const { supabase, tutor } = await ownTutorOrRedirect();
  if (tutor.row.status === "pending") {
    await supabase.from("tutors").update({ status: "draft" }).eq("id", tutor.row.id);
  }
  redirect("/dashboard");
}

/** Deletes the account, profile, photos and stats (plan: legal and trust pages). */
export async function deleteAccount(_state: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, user } = await sessionOrRedirect();
  if (formString(form, "confirm").trim().toUpperCase() !== "DELETE") {
    return { errors: ["Type DELETE to confirm."] };
  }
  if (!isAdminClientConfigured) {
    return { errors: ["Account deletion needs SUPABASE_SERVICE_ROLE_KEY on the server."] };
  }
  const tutor = await getOwnTutor(supabase, user.id);
  const admin = adminClient();
  if (tutor) {
    for (const bucket of [PHOTO_BUCKET, VERIFICATION_BUCKET]) {
      const folder = `tutors/${tutor.row.id}`;
      const { data: files } = await admin.storage.from(bucket).list(folder);
      if (files && files.length > 0) {
        await admin.storage.from(bucket).remove(files.map((file) => `${folder}/${file.name}`));
      }
    }
  }
  // Cascades to profiles, tutors, subjects, locations, events, reports,
  // enquiries, reviews and verification requests.
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("deleteAccount", error.message);
    return { errors: ["Could not delete your account. Email us and we will do it."] };
  }
  await supabase.auth.signOut();
  if (tutor) {
    refreshPublicPages(tutor.row.slug);
  }
  redirect("/?deleted=1");
}

// ---------- Enquiries inbox ----------

const enquiryStatusForm = z.object({
  id: z.uuid(),
  status: z.enum(ENQUIRY_STATUSES),
});

/** Marks a message new, replied or archived. RLS + a column grant limit this to the owner and to the status column. */
export async function setEnquiryStatus(form: FormData): Promise<void> {
  const { supabase } = await ownTutorOrRedirect();
  const parsed = enquiryStatusForm.safeParse({
    id: formString(form, "id"),
    status: formString(form, "status"),
  });
  if (parsed.success) {
    const { error } = await supabase
      .from("enquiries")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.id);
    if (error) console.error("setEnquiryStatus", error.message);
  }
  const view = formString(form, "view");
  redirect(
    `/dashboard/enquiries${ENQUIRY_STATUSES.includes(view as never) ? `?view=${view}` : ""}`,
  );
}

export async function deleteEnquiry(form: FormData): Promise<void> {
  const { supabase } = await ownTutorOrRedirect();
  const id = z.uuid().safeParse(formString(form, "id"));
  if (id.success) {
    const { error } = await supabase.from("enquiries").delete().eq("id", id.data);
    if (error) console.error("deleteEnquiry", error.message);
  }
  redirect("/dashboard/enquiries?view=archived");
}

// ---------- Verified badge ----------

/**
 * Uploads a qualification document to the private verification-docs bucket
 * (storage RLS: own folder only) and opens a request for an admin to check.
 */
export async function requestVerification(
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  const { supabase, tutor } = await ownTutorOrRedirect();
  const file = form.get("document");
  const parsed = verificationSchema.safeParse({
    docKind: formString(form, "docKind"),
    note: formString(form, "note"),
    file: file instanceof File ? { size: file.size, type: file.type } : { size: 0, type: "" },
  });
  if (!parsed.success || !(file instanceof File)) {
    return { errors: parsed.success ? ["Choose a file to upload"] : issueMessages(parsed.error) };
  }
  if (tutor.row.verified_at) {
    return { errors: ["Your profile is already verified."] };
  }

  const extension = VERIFICATION_FILE_TYPES[file.type];
  const docPath = `tutors/${tutor.row.id}/${parsed.data.docKind.replaceAll("_", "-")}-${Date.now()}.${extension}`;
  const upload = await supabase.storage
    .from(VERIFICATION_BUCKET)
    .upload(docPath, file, { contentType: file.type, upsert: false });
  if (upload.error) {
    console.error("requestVerification upload", upload.error.message);
    return { errors: ["Could not upload the file. Please try again."] };
  }

  const { error } = await supabase.from("verification_requests").insert({
    tutor_id: tutor.row.id,
    doc_path: docPath,
    doc_kind: parsed.data.docKind,
    note: parsed.data.note,
  });
  if (error) {
    await supabase.storage.from(VERIFICATION_BUCKET).remove([docPath]);
    if (error.code === "23505") {
      return { errors: ["You already have a document waiting for review."] };
    }
    console.error("requestVerification", error.message);
    return { errors: ["Could not send your request. Please try again."] };
  }
  redirect("/dashboard/verification?sent=1");
}
