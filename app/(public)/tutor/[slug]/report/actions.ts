"use server";

import { redirect } from "next/navigation";
import { serviceDb } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/db/env";
import { tutorPath, tutorReportPath } from "@/lib/routes";
import { checkPublicForm } from "@/lib/spam";
import { formString, reportSchema } from "@/lib/validation/tutor";

/**
 * Saves a "Report this profile" submission. A hidden honeypot field, optional
 * Turnstile and an hourly limit stop bots; three open reports hide the profile (database trigger).
 */
export async function submitReport(form: FormData) {
  const slug = formString(form, "slug");
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) {
    redirect("/");
  }
  // Bots fill every field; people never see this one.
  if (formString(form, "website") !== "") {
    redirect(`${tutorReportPath(slug)}/thanks`);
  }
  const parsed = reportSchema.safeParse({
    reason: formString(form, "reason"),
    details: formString(form, "details"),
    reporterContact: formString(form, "contact"),
  });
  if (!parsed.success || !isDatabaseConfigured) {
    redirect(tutorPath(slug));
  }

  const db = serviceDb();
  const check = await checkPublicForm(db, "reports", form);
  if (!check.ok) {
    redirect(`${tutorReportPath(slug)}?invalid=${check.reason}`);
  }
  try {
    // Saves nothing unless the tutor is live.
    await db.exec(
      `insert into public.reports (tutor_id, reason, details, reporter_contact, ip_hash)
       select id, $2, $3, $4, $5 from public.tutors where slug = $1 and status = 'live'`,
      [slug, parsed.data.reason, parsed.data.details, parsed.data.reporterContact, check.ipHash],
    );
  } catch (error) {
    console.error("submitReport", error);
  }
  redirect(`${tutorReportPath(slug)}/thanks`);
}
