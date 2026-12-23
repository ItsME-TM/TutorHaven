"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { refreshPublicPages } from "@/lib/tutor-account";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { approvalEmail, rejectionEmail, sendEmail, verificationEmail } from "@/lib/email";
import { absoluteUrl, tutorPath } from "@/lib/routes";
import { formString } from "@/lib/validation/tutor";

/** Runs a write and logs (instead of throwing) any database error. */
async function attempt(label: string, work: () => Promise<unknown>): Promise<boolean> {
  try {
    await work();
    return true;
  } catch (error) {
    console.error(label, error);
    return false;
  }
}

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
  await attempt("audit", () =>
    session.db.exec(
      `insert into public.audit_log (actor_id, action, target_type, target_id, note)
       values ($1, $2, $3, $4, $5)`,
      [session.user.id, action, targetType, targetId, note],
    ),
  );
}

function back(form: FormData, fallback = "/admin") {
  const target = formString(form, "back");
  redirect(target.startsWith("/admin") ? target : fallback);
}

async function loadTutor(session: Session, id: string) {
  return session.db.one<{
    id: string;
    slug: string;
    display_name: string;
    status: string;
    user_id: string;
    email: string | null;
  }>(
    `select t.id, t.slug, t.display_name, t.status, t.user_id, p.email
     from public.tutors t left join public.profiles p on p.id = t.user_id
     where t.id = $1`,
    [id],
  );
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
  const saved = await attempt("setTutorStatus", () =>
    session.db.exec(
      "update public.tutors set status = $1, reject_reason = $2, needs_recheck = false where id = $3",
      [status, status === "live" ? null : reason || null, id],
    ),
  );
  if (!saved) {
    redirect(`/admin/tutors/${id}?error=save`);
  }

  await audit(session, `status:${status}`, "tutor", id, reason);
  refresh(tutor.slug);

  const email = tutor.email ?? "";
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
  await attempt("clearRecheck", () =>
    session.db.exec("update public.tutors set needs_recheck = false where id = $1", [id]),
  );
  await audit(session, "recheck_ok", "tutor", id);
  back(form);
}

export async function closeReport(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  await attempt("closeReport", () =>
    session.db.exec("update public.reports set status = 'closed' where id = $1", [id]),
  );
  await audit(session, "report_closed", "report", id, formString(form, "note"));
  back(form, "/admin/reports");
}

/**
 * Admin inbox: marks a parent's message as forwarded to the tutor (stored as
 * "replied", which is also what the tutor's own inbox uses), or back to new.
 */
export async function setEnquiryForwarded(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  const forwarded = formString(form, "forwarded") === "1";
  await attempt("setEnquiryForwarded", () =>
    session.db.exec("update public.enquiries set status = $1 where id = $2", [
      forwarded ? "replied" : "new",
      id,
    ]),
  );
  await audit(session, forwarded ? "enquiry_forwarded" : "enquiry_reopened", "enquiry", id);
  back(form, "/admin/messages");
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
  const saved = await attempt("addSubject", () =>
    session.db.exec(
      `insert into public.subjects (slug, name_en, name_si, name_ta, category)
       values ($1, $2, $3, $4, $5)`,
      [value.slug, value.nameEn, value.nameSi, value.nameTa, value.category],
    ),
  );
  if (!saved) {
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
  const saved = await attempt("addTown", () =>
    session.db.exec(
      `insert into public.towns (district_id, slug, name_en, name_si, name_ta, lat, lng)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        value.districtId,
        value.slug,
        value.nameEn,
        value.nameSi,
        value.nameTa,
        value.lat,
        value.lng,
      ],
    ),
  );
  if (!saved) {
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
  const review = await session.db.one<{ id: string; slug: string | null }>(
    `select r.id, t.slug from public.reviews r left join public.tutors t on t.id = r.tutor_id
     where r.id = $1`,
    [id],
  );
  if (review) {
    const saved = await attempt("setReviewStatus", () =>
      session.db.exec(
        `update public.reviews
         set status = $1, moderated_at = case when $1 = 'pending' then null else now() end
         where id = $2`,
        [status, id],
      ),
    );
    if (saved) {
      await audit(session, `review:${status}`, "review", id);
      if (review.slug) refresh(review.slug);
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

  const request = await session.db.one<{
    id: string;
    tutor_id: string;
    status: string;
    slug: string | null;
    display_name: string | null;
    email: string | null;
  }>(
    `select v.id, v.tutor_id, v.status, t.slug, t.display_name, p.email
     from public.verification_requests v
     left join public.tutors t on t.id = v.tutor_id
     left join public.profiles p on p.id = t.user_id
     where v.id = $1`,
    [id],
  );
  if (!request || request.status !== "pending" || !request.slug) {
    back(form, "/admin/verification");
    return;
  }

  const saved = await attempt("decideVerification", () =>
    session.db.tx(async (tx) => {
      await tx.exec(
        `update public.verification_requests
         set status = $1, admin_note = $2, decided_at = now() where id = $3`,
        [approve ? "approved" : "rejected", note, id],
      );
      if (approve) {
        await tx.exec("update public.tutors set verified_at = now() where id = $1", [
          request.tutor_id,
        ]);
      }
    }),
  );
  if (!saved) {
    redirect("/admin/verification?error=save");
  }

  await audit(
    session,
    approve ? "verified" : "verification_rejected",
    "tutor",
    request.tutor_id,
    note,
  );
  refresh(request.slug);
  const message = verificationEmail(request.display_name ?? "", approve, note);
  await sendEmail(request.email ?? "", message.subject, message.text);
  back(form, "/admin/verification");
}

export async function revokeVerification(form: FormData) {
  const session = await adminSession();
  const id = uuid.parse(formString(form, "id"));
  const tutor = await loadTutor(session, id);
  if (tutor) {
    await attempt("revokeVerification", () =>
      session.db.exec("update public.tutors set verified_at = null where id = $1", [id]),
    );
    await audit(session, "verification_revoked", "tutor", id, formString(form, "note"));
    refresh(tutor.slug);
  }
  back(form, `/admin/tutors/${id}`);
}
