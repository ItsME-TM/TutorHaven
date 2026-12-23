"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { enquiryEmail, forwardRequestEmail, sendEmail } from "@/lib/email";
import { tutorCanReadInbox } from "@/lib/enquiry-forward";
import { tutorMessagePath, tutorPath } from "@/lib/routes";
import { checkPublicForm } from "@/lib/spam";
import { serviceDb } from "@/lib/db";
import { site } from "@/lib/site";
import { isDatabaseConfigured } from "@/lib/db/env";
import { enquirySchema, invalidFields } from "@/lib/validation/public-forms";
import { formString } from "@/lib/validation/tutor";

/**
 * Saves a parent's message to a live tutor and emails the tutor (when Resend
 * is set up). A tutor with no account email can't read it, so the message
 * also waits in the admin inbox (/admin/messages) to be forwarded on WhatsApp.
 * Honeypot, optional Turnstile and an hourly limit stop spam.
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
  if (!isDatabaseConfigured) {
    redirect(thanks);
  }

  const db = serviceDb();
  const check = await checkPublicForm(db, "enquiries", form);
  if (!check.ok) {
    redirect(`${formPath}?invalid=${check.reason}`);
  }

  const tutor = await db.one<{ id: string; display_name: string; email: string | null }>(
    `select t.id, t.display_name, p.email
     from public.tutors t left join public.profiles p on p.id = t.user_id
     where t.slug = $1 and t.status = 'live'`,
    [slug],
  );
  if (!tutor) {
    redirect(tutorPath(slug));
  }

  const input = parsed.data;
  let saved = true;
  try {
    await db.exec(
      `insert into public.enquiries
         (tutor_id, parent_name, contact_phone, contact_email, student_level, message, ip_hash)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        tutor.id,
        input.parentName,
        input.contactPhone,
        input.contactEmail,
        input.studentLevel,
        input.message,
        check.ipHash,
      ],
    );
  } catch (error) {
    console.error("sendEnquiry", error);
    saved = false;
  }
  if (!saved) {
    redirect(`${formPath}?invalid=save`);
  }

  // A tutor without an account email (added by an admin) can't read the inbox,
  // so the site's contact email gets it instead and an admin forwards it.
  const canRead = tutorCanReadInbox(tutor.email);
  after(async () => {
    const details = { tutorName: tutor.display_name, ...input };
    const message = canRead ? enquiryEmail(details) : forwardRequestEmail(details);
    const to = canRead ? (tutor.email ?? "") : site.contactEmail;
    await sendEmail(to, message.subject, message.text, input.contactEmail || undefined);
  });
  redirect(thanks);
}
