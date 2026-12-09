"use server";

import { redirect } from "next/navigation";
import { adminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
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
  if (!parsed.success || !isAdminClientConfigured) {
    redirect(tutorPath(slug));
  }

  const db = adminClient();
  const check = await checkPublicForm(db, "reports", form);
  if (!check.ok) {
    redirect(`${tutorReportPath(slug)}?invalid=${check.reason}`);
  }
  const { data: tutor } = await db
    .from("tutors")
    .select("id")
    .eq("slug", slug)
    .eq("status", "live")
    .maybeSingle<{ id: string }>();
  if (tutor) {
    const { error } = await db.from("reports").insert({
      tutor_id: tutor.id,
      reason: parsed.data.reason,
      details: parsed.data.details,
      reporter_contact: parsed.data.reporterContact,
      ip_hash: check.ipHash,
    });
    if (error) console.error("submitReport", error.message);
  }
  redirect(`${tutorReportPath(slug)}/thanks`);
}
