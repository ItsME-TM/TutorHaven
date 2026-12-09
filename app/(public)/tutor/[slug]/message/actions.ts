"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { enquiryEmail, sendEmail } from "@/lib/email";
import { tutorMessagePath, tutorPath } from "@/lib/routes";
import { checkPublicForm } from "@/lib/spam";
import { adminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { enquirySchema, invalidFields } from "@/lib/validation/public-forms";
import { formString } from "@/lib/validation/tutor";

/**
 * Saves a parent's message to a live tutor and emails the tutor (when Resend
 * is set up). Honeypot, optional Turnstile and an hourly limit stop spam.
 */
export async function sendEnquiry(form: FormData) {
  const slug = formString(form, "slug");
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) {
    redirect("/");
  }
  const formPath = tutorMessagePath(slug);
  const thanks = `${formPath}/thanks`;
  if (formString(form, "website") !== "") {
    redirect(thanks);
  }

  const parsed = enquirySchema.safeParse({
    parentName: formString(form, "parentName"),
    contactPhone: formString(form, "contactPhone"),
    contactEmail: formString(form, "contactEmail"),
    studentLevel: formString(form, "studentLevel"),
    message: formString(form, "message"),
  });
  if (!parsed.success) {
    redirect(`${formPath}?invalid=${invalidFields(parsed.error.issues)}`);
  }
  // Demo mode: nothing to save to.
  if (!isAdminClientConfigured) {
    redirect(thanks);
  }

  const db = adminClient();
  const check = await checkPublicForm(db, "enquiries", form);
  if (!check.ok) {
    redirect(`${formPath}?invalid=${check.reason}`);
  }

  const { data: tutor } = await db
    .from("tutors")
    .select("id, display_name, profiles(email)")
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle<{ id: string; display_name: string; profiles: { email: string } | null }>();
  if (!tutor) {
    redirect(tutorPath(slug));
  }

  const input = parsed.data;
  const { error } = await db.from("enquiries").insert({
    tutor_id: tutor.id,
    parent_name: input.parentName,
    contact_phone: input.contactPhone,
    contact_email: input.contactEmail,
    student_level: input.studentLevel,
    message: input.message,
    ip_hash: check.ipHash,
  });
  if (error) {
    console.error("sendEnquiry", error.message);
    redirect(`${formPath}?invalid=save`);
  }

  const tutorEmail = tutor.profiles?.email ?? "";
  after(async () => {
    const message = enquiryEmail({ tutorName: tutor.display_name, ...input });
    await sendEmail(tutorEmail, message.subject, message.text, input.contactEmail || undefined);
  });
  redirect(thanks);
}
