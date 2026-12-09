"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { refreshPublicPages } from "@/lib/tutor-account";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { approvalEmail, rejectionEmail, sendEmail, verificationEmail } from "@/lib/email";
import { absoluteUrl, tutorPath } from "@/lib/routes";
import { formString } from "@/lib/validation/tutor";

/**
 * Admin Server Actions. Every one re-checks the admin role, writes as the
 * signed-in admin (RLS + is_admin()), and records an audit_log row.
 */

async function adminSession() {
  const session = await getSession();
  if (!session || session.profile.role !== "admin") {
    redirect("/login?next=/admin");
  }
  return session;
}

type Session = Awaited<ReturnType<typeof adminSession>>;

async function audit(
  session: Session,
  action: string,
  targetType: string,
  targetId: string,
  note = "",
) {
  const { error } = await session.supabase.from("audit_log").insert({
    actor_id: session.user.id,
    action,
    target_type: targetType,
    target_id: targetId,
    note,
  });
  if (error) console.error("audit", error.message);
}

function back(form: FormData, fallback = "/admin") {
  const target = formString(form, "back");
  redirect(target.startsWith("/admin") ? target : fallback);
}

async function loadTutor(session: Session, id: string) {
  const { data } = await session.supabase
    .from("tutors")
    .select("id, slug, display_name, status, user_id, profiles(email)")
    .eq("id", id)
    .maybeSingle<{
      id: string;
      slug: string;
      display_name: string;
      status: string;
      user_id: string;
      profiles: { email: string } | null;
    }>();
  return data;
}

function refresh(slug: string) {
  refreshPublicPages(slug);
}

const uuid = z.uuid();

export async function setTutorStatus(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  const status = z
    .enum(["live", "rejected", "suspended", "draft"])
    .parse(formString(form, "status"));
  const reason = [formString(form, "reason"), formString(form, "note")]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(". ");
  if (status === "rejected" && !reason) {
    redirect(`/admin/tutors/${id}?error=reason`);
  }

  const tutor = await loadTutor(session, id);
  if (!tutor) {
    redirect("/admin");
  }
  const { error } = await session.supabase
    .from("tutors")
    .update({
      status,
      reject_reason: status === "live" ? null : reason || null,
      needs_recheck: false,
    })
    .eq("id", id);
  if (error) {
    console.error("setTutorStatus", error.message);
    redirect(`/admin/tutors/${id}?error=save`);
  }

  await audit(session, `status:${status}`, "tutor", id, reason);
  refresh(tutor.slug);

  const email = tutor.profiles?.email ?? "";
  if (status === "live" && tutor.status !== "live") {
    const message = approvalEmail(tutor.display_name, absoluteUrl(tutorPath(tutor.slug)));
    await sendEmail(email, message.subject, message.text);
  }
  if (status === "rejected") {
    const message = rejectionEmail(tutor.display_name, reason);
    await sendEmail(email, message.subject, message.text);
  }
  back(form);
}

export async function clearRecheck(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  await session.supabase.from("tutors").update({ needs_recheck: false }).eq("id", id);
  await audit(session, "recheck_ok", "tutor", id);
  back(form);
}

export async function closeReport(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  await session.supabase.from("reports").update({ status: "closed" }).eq("id", id);
  await audit(session, "report_closed", "report", id, formString(form, "note"));
  back(form, "/admin/reports");
}

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and hyphens");

const subjectSchema = z.object({
  slug: slugField,
  nameEn: z.string().trim().min(2).max(80),
  nameSi: z.string().trim().max(80),
  nameTa: z.string().trim().max(80),
  category: z.string().trim().min(2).max(40),
});

export async function addSubject(form: FormData) {
  const session = await adminSession();
  const parsed = subjectSchema.safeParse({
    slug: formString(form, "slug"),
    nameEn: formString(form, "nameEn"),
    nameSi: formString(form, "nameSi"),
    nameTa: formString(form, "nameTa"),
    category: formString(form, "category"),
  });
  if (!parsed.success) {
    redirect("/admin/taxonomy?error=subject");
  }
  const value = parsed.data;
  const { error } = await session.supabase.from("subjects").insert({
    slug: value.slug,
    name_en: value.nameEn,
    name_si: value.nameSi,
    name_ta: value.nameTa,
    category: value.category,
  });
  if (error) {
    console.error("addSubject", error.message);
    redirect("/admin/taxonomy?error=subject");
  }
  await audit(session, "subject_added", "subject", value.slug);
  updateTag("taxonomy");
  redirect("/admin/taxonomy?added=subject");
}

const townSchema = z.object({
  districtId: z.coerce.number().int().positive(),
  slug: slugField,
  nameEn: z.string().trim().min(2).max(80),
  nameSi: z.string().trim().max(80),
  nameTa: z.string().trim().max(80),
  lat: z.coerce.number().min(5.5).max(10.1),
  lng: z.coerce.number().min(79.3).max(82.1),
});

export async function addTown(form: FormData) {
  const session = await adminSession();
  const parsed = townSchema.safeParse({
    districtId: formString(form, "districtId"),
    slug: formString(form, "slug"),
    nameEn: formString(form, "nameEn"),
    nameSi: formString(form, "nameSi"),
    nameTa: formString(form, "nameTa"),
    lat: formString(form, "lat"),
    lng: formString(form, "lng"),
  });
  if (!parsed.success) {
    redirect("/admin/taxonomy?error=town");
  }
  const value = parsed.data;
  const { error } = await session.supabase.from("towns").insert({
    district_id: value.districtId,
    slug: value.slug,
    name_en: value.nameEn,
    name_si: value.nameSi,
    name_ta: value.nameTa,
    lat: value.lat,
    lng: value.lng,
  });
  if (error) {
    console.error("addTown", error.message);
    redirect("/admin/taxonomy?error=town");
  }
  await audit(session, "town_added", "town", value.slug);
  updateTag("taxonomy");
  redirect("/admin/taxonomy?added=town");
}

// ---------- Reviews ----------

export async function setReviewStatus(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  const status = z.enum(["approved", "rejected", "pending"]).parse(formString(form, "status"));
  const { data: review } = await session.supabase
    .from("reviews")
    .select("id, tutors(slug)")
    .eq("id", id)
    .maybeSingle<{ id: string; tutors: { slug: string } | null }>();
  if (review) {
    const { error } = await session.supabase
      .from("reviews")
      .update({ status, moderated_at: status === "pending" ? null : new Date().toISOString() })
      .eq("id", id);
    if (error) {
      console.error("setReviewStatus", error.message);
    } else {
      await audit(session, `review:${status}`, "review", id);
      if (review.tutors) refresh(review.tutors.slug);
    }
  }
  back(form, "/admin/reviews");
}

// ---------- Verified badge ----------

export async function decideVerification(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  const approve = formString(form, "decision") === "approve";
  const note = formString(form, "note").trim().slice(0, 500);
  if (!approve && !note) {
    redirect("/admin/verification?error=note");
  }

  const { data: request } = await session.supabase
    .from("verification_requests")
    .select("id, tutor_id, status, tutors(slug, display_name, profiles(email))")
    .eq("id", id)
    .maybeSingle<{
      id: string;
      tutor_id: string;
      status: string;
      tutors: { slug: string; display_name: string; profiles: { email: string } | null } | null;
    }>();
  if (!request || request.status !== "pending" || !request.tutors) {
    back(form, "/admin/verification");
    return;
  }

  const decided = await session.supabase
    .from("verification_requests")
    .update({
      status: approve ? "approved" : "rejected",
      admin_note: note,
      decided_at: new Date().toISOString(),
    })
    .eq("id", id);
  const verified = approve
    ? await session.supabase
        .from("tutors")
        .update({ verified_at: new Date().toISOString() })
        .eq("id", request.tutor_id)
    : { error: null };
  const error = decided.error ?? verified.error;
  if (error) {
    console.error("decideVerification", error.message);
    redirect("/admin/verification?error=save");
  }

  await audit(
    session,
    approve ? "verified" : "verification_rejected",
    "tutor",
    request.tutor_id,
    note,
  );
  refresh(request.tutors.slug);
  const message = verificationEmail(request.tutors.display_name, approve, note);
  await sendEmail(request.tutors.profiles?.email ?? "", message.subject, message.text);
  back(form, "/admin/verification");
}

export async function revokeVerification(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  const tutor = await loadTutor(session, id);
  if (tutor) {
    const { error } = await session.supabase
      .from("tutors")
      .update({ verified_at: null })
      .eq("id", id);
    if (error) console.error("revokeVerification", error.message);
    await audit(session, "verification_revoked", "tutor", id, formString(form, "note"));
    refresh(tutor.slug);
  }
  back(form, `/admin/tutors/${id}`);
}
