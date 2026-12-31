"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CLASS_TYPES, MEDIUMS, type ClassType, type Medium } from "@/lib/data/types";
import { getLevels, getSubjects, getTowns } from "@/lib/data";
import { pgErrorCode, serviceDb, type Queryable } from "@/lib/db";
import { neonAuth } from "@/lib/neon-auth";
import { slugCandidates, suggestHeadline } from "@/lib/quick-setup";
import {
  PHOTO_BUCKET,
  VERIFICATION_BUCKET,
  isPhotoStorageReady,
  isStorageConfigured,
  listFiles,
  putFile,
  removeFiles,
} from "@/lib/storage";
import { z } from "zod";
import {
  ENQUIRY_STATUSES,
  VERIFICATION_FILE_TYPES,
  verificationSchema,
} from "@/lib/validation/public-forms";
import { getOwnTutor, type OwnTutor, refreshPublicPages, tutorProgress } from "@/lib/tutor-account";
import {
  aboutSchema,
  bioSchema,
  classesSchema,
  contactSchema,
  faqsSchema,
  formString,
  formStrings,
  issueMessages,
  MAX_TUTOR_FAQS,
  photoPathSchema,
  setupSchema,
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
  const tutor = await getOwnTutor(session.db, session.user.id);
  if (!tutor) {
    redirect("/dashboard/setup");
  }
  return { ...session, tutor };
}

/** Logs the error and returns false, so callers can show a friendly message. */
async function attempt(label: string, work: () => Promise<unknown>): Promise<string | true> {
  try {
    await work();
    return true;
  } catch (error) {
    const code = pgErrorCode(error);
    if (code !== "23505") console.error(label, error);
    return code ?? "error";
  }
}

function afterSave(slug: string, status: string) {
  if (status === "live") {
    refreshPublicPages(slug);
  }
}

/** Shows the new values everywhere in the dashboard and keeps the tutor on the page. */
function savedInPlace(tutor: OwnTutor): ActionState {
  afterSave(tutor.row.slug, tutor.row.status);
  refresh();
  return { message: "Saved." };
}

/** Subject and grade pairs from the SubjectsEditor fields. */
function subjectPairs(form: FormData): { subjectId: number; levelId: number }[] {
  const pairs = new Map<string, { subjectId: number; levelId: number }>();
  for (const rowKey of formStrings(form, "row")) {
    const subjectId = Number(formString(form, `subject-${rowKey}`));
    if (!subjectId) continue;
    for (const level of formStrings(form, `levels-${rowKey}`)) {
      const levelId = Number(level);
      if (levelId) pairs.set(`${subjectId}:${levelId}`, { subjectId, levelId });
    }
  }
  return Array.from(pairs.values());
}

async function insertSubjects(
  tx: Queryable,
  tutorId: string,
  pairs: { subjectId: number; levelId: number }[],
) {
  await tx.exec(
    `insert into public.tutor_subjects (tutor_id, subject_id, level_id)
     select $1, pair.subject_id, pair.level_id
     from unnest($2::smallint[], $3::smallint[]) as pair (subject_id, level_id)`,
    [tutorId, pairs.map((pair) => pair.subjectId), pairs.map((pair) => pair.levelId)],
  );
}

function chosenMediums(form: FormData): string[] {
  return formStrings(form, "mediums").filter((value) => MEDIUMS.includes(value as Medium));
}

// ---------- One-page setup: creates the profile ----------

const SLUG_ATTEMPTS = 20;

export async function createProfile(_state: ActionState, form: FormData): Promise<ActionState> {
  const { db, user, profile } = await sessionOrRedirect();
  if (await getOwnTutor(db, user.id)) {
    redirect("/dashboard");
  }
  const parsed = setupSchema.safeParse({
    displayName: formString(form, "displayName"),
    phonePublic: formString(form, "phonePublic"),
    phoneIsWhatsapp: form.get("phoneIsWhatsapp") === "on",
    pairs: subjectPairs(form),
    mediums: chosenMediums(form),
    townId: Number(formString(form, "townId")) || null,
    online: form.get("online") === "on",
  });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const input = parsed.data;

  const [subjects, levels, towns] = await Promise.all([getSubjects(), getLevels(), getTowns()]);
  const subject = subjects.find((item) => item.id === input.pairs[0].subjectId);
  const town = towns.find((item) => item.id === input.townId) ?? null;
  if (!subject || (input.townId !== null && !town)) {
    return { errors: ["Choose a subject and a town from the lists."] };
  }
  const levelIds = new Set(
    input.pairs.filter((pair) => pair.subjectId === subject.id).map((pair) => pair.levelId),
  );
  const headline = suggestHeadline({
    subject: subject.nameEn,
    levels: levels.filter((level) => levelIds.has(level.id)).map((level) => level.nameEn),
    town: town?.nameEn ?? null,
    online: input.online,
  });

  // The link is picked for them; a taken one gets "-2", "-3" and so on.
  let result: string | true = "error";
  const slugs = slugCandidates(input.displayName, subject.slug, town?.slug ?? null, SLUG_ATTEMPTS);
  for (const slug of slugs) {
    result = await attempt("createProfile", () =>
      db.tx(async (tx) => {
        const created = await tx.one<{ id: string }>(
          `insert into public.tutors
             (user_id, slug, display_name, headline, phone_public, whatsapp, mediums, class_types)
           values ($1, $2, $3, $4, $5, $6, $7, $8)
           returning id`,
          [
            user.id,
            slug,
            input.displayName,
            headline,
            input.phonePublic,
            input.phoneIsWhatsapp ? input.phonePublic : null,
            input.mediums,
            input.online ? ["online"] : [],
          ],
        );
        if (!created) throw new Error("The profile was not created");
        await insertSubjects(tx, created.id, input.pairs);
        if (town) {
          await tx.exec(
            "insert into public.tutor_locations (tutor_id, town_id, sort) values ($1, $2, 0)",
            [created.id, town.id],
          );
        }
        if (!profile.full_name) {
          await tx.exec("update public.profiles set full_name = $1 where id = $2", [
            input.displayName,
            user.id,
          ]);
        }
      }),
    );
    if (result !== "23505") break;
    // A double tap can create the profile first; that also reports a duplicate.
    if (await getOwnTutor(db, user.id)) redirect("/dashboard");
  }
  if (result !== true) {
    return { errors: ["Could not create your profile. Please try again."] };
  }
  redirect("/dashboard?created=1");
}

// ---------- Edit profile: about you ----------

export async function saveAbout(_state: ActionState, form: FormData): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
  const parsed = aboutSchema.safeParse({
    displayName: formString(form, "displayName"),
    headline: formString(form, "headline"),
    slug: formString(form, "slug"),
    yearsExperience: formString(form, "yearsExperience"),
    qualifications: formString(form, "qualifications"),
  });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const input = parsed.data;
  // The URL is fixed once published (also enforced by a database trigger).
  const slug = tutor.row.published_at ? tutor.row.slug : input.slug;
  const result = await attempt("saveAbout", () =>
    db.exec(
      `update public.tutors set display_name = $1, headline = $2, years_experience = $3,
         qualifications = $4, slug = $5
       where id = $6`,
      [
        input.displayName,
        input.headline,
        input.yearsExperience,
        input.qualifications,
        slug,
        tutor.row.id,
      ],
    ),
  );

  if (result === "23505") {
    return { errors: ["That profile link is already taken. Try adding your town or subject."] };
  }
  if (result !== true) {
    return { errors: ["Could not save. Please try again."] };
  }
  return savedInPlace(tutor);
}

// ---------- Edit profile: contact and links ----------

export async function saveContact(_state: ActionState, form: FormData): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
  const parsed = contactSchema.safeParse({
    phonePublic: formString(form, "phonePublic"),
    whatsapp: formString(form, "whatsapp"),
    facebookUrl: formString(form, "facebookUrl"),
    youtubeUrl: formString(form, "youtubeUrl"),
  });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const input = parsed.data;
  const saved = await attempt("saveContact", () =>
    db.exec(
      `update public.tutors set phone_public = $1, whatsapp = $2, facebook_url = $3,
         youtube_url = $4
       where id = $5`,
      [input.phonePublic, input.whatsapp, input.facebookUrl, input.youtubeUrl, tutor.row.id],
    ),
  );
  if (saved !== true) {
    return { errors: ["Could not save. Please try again."] };
  }
  return savedInPlace(tutor);
}

// ---------- Edit profile: subjects and grades ----------

export async function saveSubjects(_state: ActionState, form: FormData): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
  const parsed = subjectsSchema.safeParse({ pairs: subjectPairs(form) });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }

  const saved = await attempt("saveSubjects", () =>
    db.tx(async (tx) => {
      await tx.exec("delete from public.tutor_subjects where tutor_id = $1", [tutor.row.id]);
      await insertSubjects(tx, tutor.row.id, parsed.data.pairs);
    }),
  );
  if (saved !== true) {
    return { errors: ["Could not save your subjects. Please try again."] };
  }
  return savedInPlace(tutor);
}

// ---------- Edit profile: classes, mediums, fees and locations ----------

function parseNumberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : Number.NaN;
}

export async function saveClasses(_state: ActionState, form: FormData): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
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
    mediums: chosenMediums(form),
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

  const saved = await attempt("saveClasses", () =>
    db.tx(async (tx) => {
      await tx.exec(
        `update public.tutors
         set mediums = $1, class_types = $2, fee_min_lkr = $3, fee_max_lkr = $4, timetable = $5
         where id = $6`,
        [
          input.mediums,
          input.classTypes,
          input.feeMinLkr,
          input.feeMaxLkr,
          input.timetable,
          tutor.row.id,
        ],
      );
      await tx.exec("delete from public.tutor_locations where tutor_id = $1", [tutor.row.id]);
      for (const [index, location] of input.locations.entries()) {
        await tx.exec(
          `insert into public.tutor_locations (tutor_id, town_id, venue_name, address_line,
             is_home_visit, show_exact_location, venue_lat, venue_lng, sort)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            tutor.row.id,
            location.townId,
            location.venueName,
            location.addressLine,
            location.isHomeVisit,
            location.showExactLocation,
            location.venueLat,
            location.venueLng,
            index,
          ],
        );
      }
    }),
  );
  if (saved !== true) {
    return { errors: ["Could not save your classes. Please try again."] };
  }
  return savedInPlace(tutor);
}

// ---------- Edit profile: bio and photo ----------

export async function saveBio(_state: ActionState, form: FormData): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
  const parsed = bioSchema.safeParse({ bio: formString(form, "bio") });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const saved = await attempt("saveBio", () =>
    db.exec("update public.tutors set bio = $1 where id = $2", [parsed.data.bio, tutor.row.id]),
  );
  if (saved !== true) {
    return { errors: ["Could not save your bio. Please try again."] };
  }
  // On the dashboard this also moves a draft on to its next step.
  return savedInPlace(tutor);
}

/** Largest photo the uploader may send. It resizes to 800 px WebP first (about 60 KB). */
const MAX_PHOTO_BYTES = 512 * 1024;

/**
 * Saves the profile photo. The browser resizes it to WebP first; this checks
 * the type and size, stores it in Neon's tutor-photos bucket under the tutor's
 * own folder, points the profile at it and removes the previous photo.
 */
export async function uploadPhoto(form: FormData): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
  if (!isPhotoStorageReady()) {
    return { errors: ["Photo uploads are not set up yet."] };
  }
  const file = form.get("photo");
  if (!(file instanceof File) || file.type !== "image/webp" || file.size === 0) {
    return { errors: ["Choose a JPG, PNG or WebP photo."] };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { errors: ["That photo is too large. Try a smaller one."] };
  }
  const photoPath = `tutors/${tutor.row.id}/avatar-${Date.now()}.webp`;
  if (!photoPathSchema.safeParse(photoPath).success) {
    return { errors: ["Unexpected photo path."] };
  }
  try {
    await putFile(PHOTO_BUCKET, photoPath, new Uint8Array(await file.arrayBuffer()), file.type);
  } catch (error) {
    console.error("uploadPhoto", error);
    return { errors: ["Upload failed. Please try again."] };
  }

  const previous = tutor.row.photo_path;
  const saved = await attempt("uploadPhoto", () =>
    db.exec("update public.tutors set photo_path = $1 where id = $2", [photoPath, tutor.row.id]),
  );
  if (saved !== true) {
    await removeFiles(PHOTO_BUCKET, [photoPath]);
    return { errors: ["Could not save your photo. Please try again."] };
  }
  if (previous && previous !== photoPath) {
    await removeFiles(PHOTO_BUCKET, [previous]);
  }
  afterSave(tutor.row.slug, tutor.row.status);
  return { message: "Photo saved." };
}

// ---------- Edit profile: tutor-written FAQ ----------

export async function saveFaqs(_state: ActionState, form: FormData): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
  const parsed = faqsSchema.safeParse({
    faqs: Array.from({ length: MAX_TUTOR_FAQS }, (_, index) => ({
      question: formString(form, `question-${index}`),
      answer: formString(form, `answer-${index}`),
    })),
  });
  if (!parsed.success) {
    return { errors: issueMessages(parsed.error) };
  }
  const saved = await attempt("saveFaqs", () =>
    db.exec("update public.tutors set faqs = $1::jsonb where id = $2", [
      JSON.stringify(parsed.data.faqs),
      tutor.row.id,
    ]),
  );
  if (saved !== true) {
    return { errors: ["Could not save your questions. Please try again."] };
  }
  return savedInPlace(tutor);
}

// ---------- Review and account ----------

export async function submitForReview(_state: ActionState, _form: FormData): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
  const { missing } = tutorProgress(tutor);
  if (missing.length > 0) {
    return {
      errors: [`Before sending for review, add ${missing.map((item) => item.what).join(", ")}.`],
    };
  }
  if (!["draft", "rejected"].includes(tutor.row.status)) {
    return { errors: ["Your profile is already in review or live."] };
  }
  const saved = await attempt("submitForReview", () =>
    db.exec("update public.tutors set status = 'pending' where id = $1", [tutor.row.id]),
  );
  if (saved !== true) {
    return { errors: ["Could not send for review. Please try again."] };
  }
  redirect("/dashboard?submitted=1");
}

export async function withdrawFromReview(): Promise<void> {
  const { db, tutor } = await ownTutorOrRedirect();
  if (tutor.row.status === "pending") {
    await db.exec("update public.tutors set status = 'draft' where id = $1", [tutor.row.id]);
  }
  redirect("/dashboard");
}

/** Deletes the account, profile, photos and stats (plan: legal and trust pages). */
export async function deleteAccount(_state: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await sessionOrRedirect();
  if (formString(form, "confirm").trim().toUpperCase() !== "DELETE") {
    return { errors: ["Type DELETE to confirm."] };
  }
  const tutor = await getOwnTutor(db, user.id);
  if (tutor && isStorageConfigured) {
    for (const bucket of [PHOTO_BUCKET, VERIFICATION_BUCKET]) {
      try {
        await removeFiles(bucket, await listFiles(bucket, `tutors/${tutor.row.id}/`));
      } catch (error) {
        console.error("deleteAccount files", bucket, error);
      }
    }
  }
  // Cascades to profiles, tutors, subjects, locations, events, reports,
  // enquiries, reviews and verification requests.
  const deleted = await attempt("deleteAccount", () =>
    serviceDb().exec("delete from auth.users where id = $1", [user.id]),
  );
  if (deleted !== true) {
    return { errors: ["Could not delete your account. Email us and we will do it."] };
  }
  // Then the sign-in account itself at Neon Auth, which also ends the session.
  const auth = neonAuth();
  if (auth) {
    const { error } = await auth.deleteUser({});
    if (error) {
      console.error("deleteAccount sign-in account", error.message);
      await auth.signOut();
    }
  }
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
  const { db } = await ownTutorOrRedirect();
  const parsed = enquiryStatusForm.safeParse({
    id: formString(form, "id"),
    status: formString(form, "status"),
  });
  if (parsed.success) {
    await attempt("setEnquiryStatus", () =>
      db.exec("update public.enquiries set status = $1 where id = $2", [
        parsed.data.status,
        parsed.data.id,
      ]),
    );
  }
  const view = formString(form, "view");
  redirect(
    `/dashboard/enquiries${ENQUIRY_STATUSES.includes(view as never) ? `?view=${view}` : ""}`,
  );
}

export async function deleteEnquiry(form: FormData): Promise<void> {
  const { db } = await ownTutorOrRedirect();
  const id = z.uuid().safeParse(formString(form, "id"));
  if (id.success) {
    await attempt("deleteEnquiry", () =>
      db.exec("delete from public.enquiries where id = $1", [id.data]),
    );
  }
  redirect("/dashboard/enquiries?view=archived");
}

// ---------- Verified badge ----------

/**
 * Uploads a qualification document to the private verification-docs bucket
 * (always under the tutor's own folder) and opens a request for an admin to check.
 */
export async function requestVerification(
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  const { db, tutor } = await ownTutorOrRedirect();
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
  if (!isStorageConfigured) {
    return { errors: ["Document uploads are not set up yet."] };
  }

  const extension = VERIFICATION_FILE_TYPES[file.type];
  const docPath = `tutors/${tutor.row.id}/${parsed.data.docKind.replaceAll("_", "-")}-${Date.now()}.${extension}`;
  try {
    await putFile(
      VERIFICATION_BUCKET,
      docPath,
      new Uint8Array(await file.arrayBuffer()),
      file.type,
    );
  } catch (error) {
    console.error("requestVerification upload", error);
    return { errors: ["Could not upload the file. Please try again."] };
  }

  const saved = await attempt("requestVerification", () =>
    db.exec(
      `insert into public.verification_requests (tutor_id, doc_path, doc_kind, note)
       values ($1, $2, $3, $4)`,
      [tutor.row.id, docPath, parsed.data.docKind, parsed.data.note],
    ),
  );
  if (saved !== true) {
    await removeFiles(VERIFICATION_BUCKET, [docPath]);
    if (saved === "23505") {
      return { errors: ["You already have a document waiting for review."] };
    }
    return { errors: ["Could not send your request. Please try again."] };
  }
  redirect("/dashboard/verification?sent=1");
}
