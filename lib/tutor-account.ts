import "server-only";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { pingIndexNow } from "@/lib/indexnow";
import { tutorPath } from "@/lib/routes";
import type { Queryable } from "@/lib/db";
import { completeness, missingForReview, type CompletenessInput } from "@/lib/completeness";
import {
  TUTOR_COLUMNS,
  type TutorLocationRow,
  type TutorRow,
  type TutorSubjectRow,
} from "@/lib/data/db-source";

/** The signed-in tutor's own profile, including private fields and drafts. */
export type OwnTutor = {
  row: TutorRow & { reject_reason: string | null; needs_recheck: boolean };
  subjects: TutorSubjectRow[];
  locations: (TutorLocationRow & { id: string })[];
};

export async function getOwnTutor(db: Queryable, userId: string): Promise<OwnTutor | null> {
  const row = await db.one<OwnTutor["row"]>(
    `select ${TUTOR_COLUMNS}, reject_reason, needs_recheck from public.tutors where user_id = $1`,
    [userId],
  );
  if (!row) {
    return null;
  }
  const [subjects, locations] = await Promise.all([
    db.many<TutorSubjectRow>(
      "select tutor_id, subject_id, level_id from public.tutor_subjects where tutor_id = $1",
      [row.id],
    ),
    db.many<OwnTutor["locations"][number]>(
      "select * from public.tutor_locations where tutor_id = $1 order by sort",
      [row.id],
    ),
  ]);
  return { row, subjects, locations };
}

export function completenessInput(tutor: OwnTutor): CompletenessInput {
  return {
    displayName: tutor.row.display_name,
    headline: tutor.row.headline,
    bio: tutor.row.bio,
    hasPhoto: tutor.row.photo_path !== null,
    subjectCount: tutor.subjects.length,
    locationCount: tutor.locations.length,
    teachesOnline: tutor.row.class_types.includes("online"),
    phonePublic: tutor.row.phone_public,
    mediumCount: tutor.row.mediums.length,
    qualifications: tutor.row.qualifications,
    feeMinLkr: tutor.row.fee_min_lkr,
    timetable: tutor.row.timetable,
  };
}

export function tutorProgress(tutor: OwnTutor) {
  const input = completenessInput(tutor);
  return { ...completeness(input), missing: missingForReview(input) };
}

/**
 * Public pages that show this tutor refresh on their next visit, and Bing /
 * Yandex are told the profile changed (IndexNow, after the response is sent).
 */
export function refreshPublicPages(slug: string) {
  updateTag("tutors");
  updateTag(`tutor:${slug}`);
  after(() => pingIndexNow([tutorPath(slug)]));
}
